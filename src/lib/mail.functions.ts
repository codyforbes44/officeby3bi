import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resendFetch, type ResendDomain } from "./resend.server";

const domainRe = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

function inboundRecord(name: string) {
  // Resend inbound MX record — shown so users can receive mail on the domain.
  return {
    record: "Receiving",
    name,
    type: "MX",
    value: "inbound-smtp.resend.com",
    priority: 10,
    status: "not_started",
  };
}

async function syncDomain(supabase: any, row: { id: string; name: string }, d: ResendDomain) {
  const records = [...(d.records ?? [])];
  if (!records.some((r) => r.type === "MX" && r.record === "Receiving")) {
    records.push(inboundRecord(row.name) as any);
  }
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
      const created = await resendFetch<ResendDomain>("/domains", {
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
    await resendFetch(`/domains/${row.provider_id}/verify`, { method: "POST" }).catch(() => null);
    const d = await resendFetch<ResendDomain>(`/domains/${row.provider_id}`);
    await syncDomain(supabase, row, d);
    return { status: d.status };
  });

export const deleteDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: row } = await supabase.from("domains").select("provider_id").eq("id", data.id).single();
    if (row?.provider_id) await resendFetch(`/domains/${row.provider_id}`, { method: "DELETE" }).catch(() => null);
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
        to: z.array(z.string().email()).min(1).max(50),
        cc: z.array(z.string().email()).max(50).default([]),
        subject: z.string().max(998),
        text: z.string().max(200000),
        inReplyTo: z.string().max(500).optional(),
        draftId: z.string().uuid().optional(),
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
    if ((mb as any).domains?.status !== "verified") throw new Error("This domain isn't verified yet.");
    const from = mb.display_name ? `${mb.display_name} <${mb.address}>` : mb.address;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const html = `<div style="font-family:sans-serif;white-space:pre-wrap">${esc(data.text)}</div>`;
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
      }),
    });
    await supabase.from("emails").insert({
      owner_id: userId,
      mailbox_id: mb.id,
      folder: "sent",
      from_address: mb.address,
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
    });
    if (data.draftId) await supabase.from("emails").delete().eq("id", data.draftId);
    return { ok: true };
  });

const AI_PROMPTS = {
  summarize: "Summarize the following email concisely in 2-4 bullet points:",
  reply: "Write a short, professional reply to the following email. Return only the reply body, no subject line:",
  draft: "Draft a professional email for the following request. Return only the email body, no subject line:",
} as const;

export const aiAssist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ mode: z.enum(["summarize", "reply", "draft"]), input: z.string().min(1).max(40000) }).parse(d),
  )
  .handler(async ({ data }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured");
    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        input: `${AI_PROMPTS[data.mode]}\n\n${data.input}`,
      }),
    });
    if (res.status === 429) throw new Error("AI is busy right now. Try again in a moment.");
    if (res.status === 402) throw new Error("AI credits are used up. Add credits to keep using AI.");
    if (!res.ok) {
      console.error("AI error", res.status, await res.text());
      throw new Error("AI request failed");
    }
    const json = await res.json();
    let text: string = json.output_text ?? "";
    if (!text && Array.isArray(json.output)) {
      text = json.output
        .flatMap((o: any) => (Array.isArray(o.content) ? o.content : []))
        .filter((c: any) => c.type === "output_text")
        .map((c: any) => c.text)
        .join("");
    }
    return { text };
  });
