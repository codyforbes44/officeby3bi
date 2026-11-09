import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resendFetch, type ResendDomain } from "./resend.server";
import { mailFolderDestination, systemFolderIds, folderPath } from "./mail-folders";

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
    const { sendAsOwner } = await import("./send.server");
    await sendAsOwner(context.supabase, context.userId, data);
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
  .handler(async ({ data, context }) => {
    const { runAi } = await import("./ai.server");
    const { data: prof } = await context.supabase.from("profiles").select("ai_provider").eq("id", context.userId).maybeSingle();
    const provider = prof?.ai_provider === "muse" ? "muse" : "lovable";
    const text = await runAi(provider, `${AI_PROMPTS[data.mode]}\n\n${data.input}`);
    return { text, provider };
  });

export const setAiProvider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ provider: z.enum(["lovable", "muse"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update({ ai_provider: data.provider }).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Muse mailbox organizer ----------

const organizationFolder = z.union([z.enum(["inbox", "archive", "spam", "trash"]), z.string().uuid()]);
const organizationSuggestion = z.object({
  emailId: z.string().uuid(),
  folder: organizationFolder.nullable().default(null),
  category: z.string().trim().min(1).max(40).nullable().default(null),
  reason: z.string().trim().min(1).max(240),
});

export type OrganizationSuggestion = z.infer<typeof organizationSuggestion> & {
  subject: string;
  fromAddress: string;
  currentFolder: string;
};

function extractJsonArray(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const source = fenced ?? text.slice(text.indexOf("["), text.lastIndexOf("]") + 1);
  if (!source) throw new Error("Meta Muse returned an unreadable organization plan. Try again.");
  try {
    return JSON.parse(source);
  } catch {
    throw new Error("Meta Muse returned an unreadable organization plan. Try again.");
  }
}

export const planMailOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      folder: mailFolderDestination,
      mailboxId: z.string().uuid().optional(),
      ids: z.array(z.string().uuid()).min(1).max(100).optional(),
      offset: z.number().int().min(0).default(0),
      limit: z.number().int().min(1).max(100).default(100),
      mode: z.enum(["cleanup", "categorize", "both"]),
      instructions: z.string().trim().max(1000).default(""),
      provider: z.enum(["muse", "lovable"]).default("muse"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    let query = context.supabase
      .from("emails")
      .select("id,folder,custom_folder_id,from_address,from_name,to_addresses,subject,snippet,created_at,read")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    query = systemFolderIds.some((id) => id === data.folder) ? query.eq("folder", data.folder as typeof systemFolderIds[number]).is("custom_folder_id", null) : query.eq("custom_folder_id", data.folder);
    if (data.mailboxId) query = query.eq("mailbox_id", data.mailboxId);
    query = data.ids ? query.in("id", data.ids) : query.range(data.offset, data.offset + data.limit - 1);
    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    if (!rows?.length) return { suggestions: [] as OrganizationSuggestion[], scanned: 0 };

    const allowMoves = data.mode !== "categorize" && data.folder !== "sent" && data.folder !== "drafts";
    const allowCategories = data.mode !== "cleanup";
    const { data: folders, error: folderError } = await context.supabase.from("mail_folders").select("id,name,parent_id,parent_system");
    if (folderError) throw new Error(folderError.message);
    const allowed = new Set<string>(["inbox", "archive", "spam", "trash", ...(folders ?? []).map((f) => f.id)]);
    const messages = rows.map((row) => ({
      id: row.id,
      folder: row.custom_folder_id ?? row.folder,
      from: row.from_name ? `${row.from_name} <${row.from_address}>` : row.from_address,
      to: row.to_addresses,
      subject: row.subject,
      date: row.created_at,
      read: row.read,
      snippet: (row.snippet ?? "").slice(0, 500),
    }));
    const prompt = `You organize an email mailbox. Return ONLY a JSON array. Each item must be {"emailId":"uuid","folder":"inbox|archive|spam|trash or an existing custom folder UUID" or null,"category":"short reusable category" or null,"reason":"brief reason"}.

Existing custom folders (use their exact IDs; never invent folders): ${JSON.stringify((folders ?? []).map((f) => ({ id: f.id, path: folderPath(f.id, folders ?? []) })))}

Rules:
- Include only messages where a useful change is warranted. Never invent IDs.
- Folder moves allowed: ${allowMoves ? "yes" : "no; folder must be null"}.
- Categories allowed: ${allowCategories ? "yes; use a small consistent set such as Work, Receipts, Newsletters, Personal, Travel" : "no; category must be null"}.
- Do not move legitimate mail to Trash unless the user's instruction clearly requests it.
- Use Spam only for clearly unwanted or deceptive mail.
- Do not suggest the current folder as a destination.
${data.instructions ? `- User instructions: ${data.instructions}` : ""}

Messages:
${JSON.stringify(messages)}`;
    const { runAi } = await import("./ai.server");
    const raw = await runAi(data.provider, prompt);
    const parsed = z.array(organizationSuggestion).max(200).safeParse(extractJsonArray(raw));
    if (!parsed.success) throw new Error("Meta Muse returned an invalid organization plan. Try again.");
    const byId = new Map(rows.map((row) => [row.id, row] as const));
    const suggestions: OrganizationSuggestion[] = [];
    for (const item of parsed.data) {
      const row = byId.get(item.emailId);
      if (!row) continue;
      const folder = allowMoves && item.folder && allowed.has(item.folder) && item.folder !== (row.custom_folder_id ?? row.folder) ? item.folder : null;
      const category = allowCategories ? item.category : null;
      if (!folder && !category) continue;
      suggestions.push({
        ...item,
        folder,
        category,
        subject: row.subject || "(no subject)",
        fromAddress: row.from_address,
        currentFolder: row.custom_folder_id ?? row.folder,
      });
    }
    return { suggestions, scanned: rows.length };
  });

export const applyMailOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ suggestions: z.array(organizationSuggestion).min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const moves = data.suggestions
      .filter((item) => item.folder)
      .map((item) => ({ email_id: item.emailId, folder: item.folder }));
    const categories = data.suggestions
      .filter((item) => item.category)
      .map((item) => ({ email_id: item.emailId, category: item.category }));
    const { data: result, error } = await context.supabase.rpc("apply_mail_organization", {
      _moves: moves,
      _categories: categories,
    });
    if (error) throw new Error(error.message);
    return result as { moved: number; categorized: number };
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
