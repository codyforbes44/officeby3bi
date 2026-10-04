import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resendFetch, type ResendDomain } from "./resend.server";

// "partially_verified" = sending records OK, only the incoming-mail record is missing.
const SENDABLE = new Set(["verified", "partially_verified"]);
const domainRe = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

async function syncDomain(supabase: any, row: { id: string; name: string }, d: ResendDomain) {
  const records = [...(d.records ?? [])];
  const { error } = await supabase
    .from("domains")
    .update({ status: d.status, records, provider_id: d.id })
    .eq("id", row.id);
  if (error) throw new Error(error.message);
}

export const addDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ name: z.string().trim().toLowerCase().regex(domainRe).max(253) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("domains")
      .insert({ owner_id: userId, name: data.name })
      .select("id,name")
      .single();
    if (error) throw new Error(error.code === "23505" ? "That domain is already added." : error.message);
    try {
      // Reuse the domain if it already exists in the connected Resend account.
      const list = await resendFetch<{ data: ResendDomain[] }>("/domains");
      const existing = list.data?.find((x) => x.name === data.name);
      const created = existing
        ? await resendFetch<ResendDomain>(`/domains/${existing.id}`)
        : await resendFetch<ResendDomain>("/domains", {
            method: "POST",
            body: JSON.stringify({ name: data.name, capabilities: { sending: "enabled", receiving: "enabled" } }),
          });
      await syncDomain(supabase, row, created);
    } catch (e) {
      await supabase.from("domains").delete().eq("id", row.id);
      throw e;
    }
    return { id: row.id };
  });

export const verifyDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: row } = await supabase.from("domains").select("id,name,provider_id").eq("id", data.id).single();
    if (!row?.provider_id) throw new Error("Domain not found");
    // Only ask Resend to re-check when not already verified; a re-check briefly flips status to "pending" and pauses sending.
    let d = await resendFetch<ResendDomain>(`/domains/${row.provider_id}`);
    if (d.status !== "verified") {
      await resendFetch(`/domains/${row.provider_id}/verify`, { method: "POST" }).catch(() => null);
      d = await resendFetch<ResendDomain>(`/domains/${row.provider_id}`);
    }
    await syncDomain(supabase, row, d);
    return { status: d.status };
  });

export const deleteDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    // Only unlink from the app; the domain stays in the Resend account so other uses aren't broken.
    const { error } = await supabase.from("domains").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const sendEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        mailboxId: z.string().uuid(),
        aliasId: z.string().uuid().optional(),
        to: z.array(z.string().email()).min(1).max(50),
        cc: z.array(z.string().email()).max(50).default([]),
        subject: z.string().max(998),
        text: z.string().max(200000),
        inReplyTo: z.string().max(500).optional(),
        draftId: z.string().uuid().optional(),
        attachments: z
          .array(
            z.object({
              path: z.string().min(1).max(1024),
              filename: z.string().min(1).max(255),
              contentType: z.string().max(255).nullable().optional(),
              size: z.number().int().min(0).max(10 * 1024 * 1024),
            }),
          )
          .max(20)
          .default([]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: mb } = await supabase
      .from("mailboxes")
      .select("id,address,display_name,domains(status)")
      .eq("id", data.mailboxId)
      .single();
    if (!mb) throw new Error("Choose an address to send from.");
    if (!SENDABLE.has((mb as any).domains?.status)) throw new Error("This domain isn't verified yet.");
    let fromAddress = mb.address;
    if (data.aliasId) {
      const { data: al } = await supabase
        .from("mailbox_aliases")
        .select("address,mailbox_id,domains(status)")
        .eq("id", data.aliasId)
        .single();
      if (!al || al.mailbox_id !== mb.id) throw new Error("That alias doesn't belong to this address.");
      if (!SENDABLE.has((al as any).domains?.status)) throw new Error("The alias's domain isn't verified yet.");
      fromAddress = al.address;
    }
    const from = mb.display_name ? `${mb.display_name} <${fromAddress}>` : fromAddress;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const html = `<div style="font-family:sans-serif;white-space:pre-wrap">${esc(data.text)}</div>`;
    const total = data.attachments.reduce((n, a) => n + a.size, 0);
    if (total > 10 * 1024 * 1024) throw new Error("Attachments can be 10 MB in total at most.");
    const files: { filename: string; content: string; content_type?: string }[] = [];
    for (const a of data.attachments) {
      if (!a.path.startsWith(`${userId}/`)) throw new Error("Attachment not found.");
      const { data: blob, error } = await supabase.storage.from("attachments").download(a.path);
      if (error || !blob) throw new Error(`Couldn't read attachment ${a.filename}.`);
      const buf = Buffer.from(await blob.arrayBuffer());
      files.push({ filename: a.filename, content: buf.toString("base64"), ...(a.contentType ? { content_type: a.contentType } : {}) });
    }
    const sent = await resendFetch<{ id: string }>("/emails", {
      method: "POST",
      body: JSON.stringify({
        from,
        to: data.to,
        cc: data.cc.length ? data.cc : undefined,
        subject: data.subject || "(no subject)",
        text: data.text,
        html,
        headers: data.inReplyTo ? { "In-Reply-To": data.inReplyTo, References: data.inReplyTo } : undefined,
        attachments: files.length ? files : undefined,
      }),
    });
    const { data: row } = await supabase
      .from("emails")
      .insert({
        owner_id: userId,
        mailbox_id: mb.id,
        folder: "sent",
        from_address: fromAddress,
        from_name: mb.display_name,
        to_addresses: data.to,
        cc_addresses: data.cc,
        subject: data.subject || "(no subject)",
        text_body: data.text,
        html,
        snippet: data.text.slice(0, 160),
        read: true,
        message_id: sent.id,
        in_reply_to: data.inReplyTo ?? null,
        alias_id: data.aliasId ?? null,
      })
      .select("id")
      .single();
    if (row && data.attachments.length) {
      await supabase.from("email_attachments").insert(
        data.attachments.map((a) => ({
          email_id: row.id,
          owner_id: userId,
          filename: a.filename,
          content_type: a.contentType ?? null,
          size: a.size,
          storage_path: a.path,
        })),
      );
    }
    if (data.draftId) await supabase.from("emails").delete().eq("id", data.draftId);
    return { ok: true };
  });

const AI_PROMPTS = {
  summarize: "Summarize the following email concisely in 2-4 bullet points:",
  reply: "Write a short, professional reply to the following email. Return only the reply body, no subject line:",
  draft: "Draft a professional email for the following request. Return only the email body, no subject line:",
  insights:
    "Analyze the email below. First write 'KEY DETAILS' followed by short bullet points covering: who it's from and what they want, any dates/deadlines, amounts or numbers, and action items for the recipient (omit categories that don't apply). Then write a line containing only ===REPLY=== followed by a short, friendly, professional suggested reply body (no subject line, no placeholders like [Name] unless unavoidable).",
} as const;

export const aiAssist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ mode: z.enum(["summarize", "reply", "draft", "insights"]), input: z.string().min(1).max(40000) }).parse(d),
  )
  .handler(async ({ data }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured");
    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Lovable-API-Key": key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        input: `${AI_PROMPTS[data.mode]}\n\n${data.input}`,
        reasoning: { effort: "low" },
        store: false,
        stream: true,
      }),
    });
    if (res.status === 429) throw new Error("AI is busy right now. Try again in a moment.");
    if (res.status === 402) throw new Error("AI credits are used up. Add credits to keep using AI.");
    if (res.status === 403) throw new Error("AI isn't available for this workspace right now.");
    if (!res.ok || !res.body) {
      console.error("AI error", res.status, await res.text());
      throw new Error("AI request failed");
    }
    // Consume the SSE stream server-side and return the final text.
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let text = "";
    let failed: string | null = null;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const ev = JSON.parse(payload);
          if (ev.type === "response.output_text.delta") text += ev.delta ?? "";
          else if (ev.type === "response.failed" || ev.type === "error")
            failed = ev.response?.error?.message ?? ev.message ?? "AI request failed";
        } catch {}
      }
    }
    if (failed) throw new Error(failed);
    if (!text.trim()) throw new Error("The AI didn't return an answer for this email.");
    return { text: text.trim() };
  });

// ---------- Spam & unsubscribe ----------

function senderPattern(address: string) {
  return address.trim().toLowerCase();
}

/** Moves emails to Spam and blocks their senders. */
export const reportSpam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(200), block: z.boolean().default(true) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase.from("emails").select("id,from_address").in("id", data.ids);
    if (error) throw new Error(error.message);
    await supabase.from("emails").update({ folder: "spam", spam_reason: "reported" }).in("id", data.ids);
    if (data.block) {
      const patterns = [...new Set((rows ?? []).map((r) => senderPattern(r.from_address)).filter(Boolean))];
      if (patterns.length) {
        await supabase.from("sender_rules").delete().in("pattern", patterns).eq("kind", "allow");
        await supabase.from("sender_rules").upsert(patterns.map((p) => ({ owner_id: userId, pattern: p, kind: "block" })), { onConflict: "owner_id,pattern" });
      }
    }
    return { count: rows?.length ?? 0 };
  });

/** Moves emails back to the Inbox and trusts their senders. */
export const notSpam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase.from("emails").select("id,from_address").in("id", data.ids);
    if (error) throw new Error(error.message);
    await supabase.from("emails").update({ folder: "inbox", spam_reason: null }).in("id", data.ids);
    const patterns = [...new Set((rows ?? []).map((r) => senderPattern(r.from_address)).filter(Boolean))];
    if (patterns.length) {
      await supabase.from("sender_rules").delete().in("pattern", patterns).eq("kind", "block");
      await supabase.from("sender_rules").upsert(patterns.map((p) => ({ owner_id: userId, pattern: p, kind: "allow" })), { onConflict: "owner_id,pattern" });
    }
    return { count: rows?.length ?? 0 };
  });

export const emptySpam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data: rows } = await supabase.from("emails").select("id").eq("folder", "spam");
    const ids = (rows ?? []).map((r) => r.id);
    if (!ids.length) return { count: 0 };
    const { data: files } = await supabase.from("email_attachments").select("storage_path").in("email_id", ids);
    if (files?.length) await supabase.storage.from("attachments").remove(files.map((f) => f.storage_path));
    await supabase.from("email_attachments").delete().in("email_id", ids);
    const { error } = await supabase.from("emails").delete().in("id", ids);
    if (error) throw new Error(error.message);
    return { count: ids.length };
  });

function parseListUnsubscribe(h: string) {
  const items = [...h.matchAll(/<([^>]+)>/g)].map((m) => (m[1] ?? "").trim());
  return {
    https: items.find((u) => /^https:\/\//i.test(u)) ?? null,
    http: items.find((u) => /^http:\/\//i.test(u)) ?? null,
    mailto: items.find((u) => /^mailto:/i.test(u)) ?? null,
  };
}

function isPublicHost(host: string) {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a, b] = h.split(".").map(Number) as [number, number];
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return false;
  }
  if (h.startsWith("[") || h.includes(":")) return false;
  return true;
}

/**
 * Unsubscribes from a mailing list using the best method the sender offers:
 * RFC 8058 one-click POST → mailto via Resend → return a URL for the user to open.
 */
export const unsubscribe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ emailId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ method: "one_click" | "email" | "link"; url?: string }> => {
    const { supabase } = context;
    const { data: e, error } = await supabase
      .from("emails")
      .select("id,from_address,list_id,list_unsubscribe,list_unsubscribe_post,mailbox_id,to_addresses")
      .eq("id", data.emailId)
      .single();
    if (error || !e) throw new Error("Email not found");
    if (!e.list_unsubscribe) throw new Error("This sender doesn't offer an unsubscribe option.");
    const opts = parseListUnsubscribe(e.list_unsubscribe);

    const markDone = async () => {
      const now = new Date().toISOString();
      const q = supabase.from("emails").update({ unsubscribed_at: now });
      await (e.list_id ? q.eq("list_id", e.list_id) : q.eq("from_address", e.from_address));
    };

    let method: "one_click" | "email" | "link" | null = null;
    if (opts.https && e.list_unsubscribe_post && isPublicHost(new URL(opts.https).hostname)) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 10_000);
        const r = await fetch(opts.https, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "List-Unsubscribe=One-Click",
          redirect: "manual",
          signal: ctrl.signal,
        });
        clearTimeout(t);
        if (r.status < 400) method = "one_click";
      } catch (err) {
        console.error("One-click unsubscribe failed", err);
      }
    }
    if (!method && opts.mailto && e.mailbox_id) {
      const { data: mb } = await supabase.from("mailboxes").select("address,display_name,domains(status)").eq("id", e.mailbox_id).single();
      const st = (mb as any)?.domains?.status;
      if (mb && SENDABLE.has(st)) {
        const u = new URL(opts.mailto);
        const to = decodeURIComponent(u.pathname);
        if (/^[^\s@]+@[^\s@]+$/.test(to)) {
          await resendFetch("/emails", {
            method: "POST",
            body: JSON.stringify({
              from: mb.display_name ? `${mb.display_name} <${mb.address}>` : mb.address,
              to: [to],
              subject: u.searchParams.get("subject") || "unsubscribe",
              text: u.searchParams.get("body") || "Please unsubscribe me from this list.",
            }),
          });
          method = "email";
        }
      }
    }
    if (!method) {
      const url = opts.https ?? opts.http;
      if (!url) throw new Error("Couldn't unsubscribe automatically. Use the link inside the email.");
      await markDone();
      return { method: "link", url };
    }
    await markDone();
    return { method };
  });
