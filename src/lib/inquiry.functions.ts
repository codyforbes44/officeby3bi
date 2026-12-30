import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { BRAND } from "./brand";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Public: saves every request as a lead first, then archives it and emails the alert via Resend. */
export const submitInquiry = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      name: z.string().trim().min(1).max(120).regex(/^[^\u0000-\u001f\u007f<>]*$/),
      email: z.string().trim().email().max(254),
      company: z.string().trim().max(160).regex(/^[^\u0000-\u001f\u007f<>]*$/).optional(),
      message: z.string().trim().min(10).max(4000),
      website: z.string().max(500).optional(), // honeypot: hidden from people, filled by bots
      source: z.enum(["integrations", "contact"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    // A filled honeypot gets the normal answer and nothing else: no row, no inbox copy, no alert.
    if (data.website) return { ok: true as const };
    // Counted in the database per visitor, per typed address and overall before anything is stored or sent; refused if the count fails.
    const { guardPublic, PUBLIC_LIMITS, LimitError } = await import("./quota.server");
    let ip: string;
    try {
      ({ ip } = await guardPublic("inquiry", PUBLIC_LIMITS.inquiry, [`from:${data.email.toLowerCase()}`]));
    } catch (e) {
      throw new Error(e instanceof LimitError && e.kind === "limited"
        ? "Too many requests — please try again later."
        : `Couldn't send your message right now. Please email ${BRAND.supportEmail}.`);
    }

    const source = data.source ?? "contact";
    const kind = source === "contact" ? "Contact message" : "Integration request";
    const subject = `${kind}: ${data.company || data.name}`;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Save the lead. This is the only step that must succeed.
    const { data: lead, error: leadErr } = await supabaseAdmin
      .from("leads")
      .insert({ source, name: data.name, email: data.email, company: data.company || null, message: data.message, ip })
      .select("id")
      .single();
    if (leadErr || !lead) {
      console.error("Lead save failed", leadErr);
      throw new Error(`Couldn't send your message right now. Please email ${BRAND.supportEmail}.`);
    }

    const text = [
      source === "contact" ? "New message from the Ʒʙɪ Contact page" : "New integration request from the Ʒʙɪ integrations page",
      "Sent through the public website form. The name and address below were typed by the visitor and are not verified.",
      "",
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      data.company ? `Company: ${data.company}` : null,
      "",
      data.message,
    ].filter((l) => l !== null).join("\n");

    // 2. Archive into the support inbox (best effort). The copy is filed as coming from the website form itself,
    //    never under the address a visitor typed, so a form post can't pose as mail from a real person or join a thread.
    try {
      let mb = (await supabaseAdmin.from("mailboxes").select("id, owner_id").eq("address", BRAND.supportEmail).maybeSingle()).data;
      if (!mb) {
        const alias = (await supabaseAdmin.from("mailbox_aliases").select("mailbox_id").eq("address", BRAND.supportEmail).maybeSingle()).data;
        if (alias) mb = (await supabaseAdmin.from("mailboxes").select("id, owner_id").eq("id", alias.mailbox_id).maybeSingle()).data;
      }
      if (mb) {
        await supabaseAdmin.from("emails").insert({
          owner_id: mb.owner_id, mailbox_id: mb.id, folder: "inbox",
          from_address: BRAND.systemEmail, from_name: "Ʒʙɪ website form", to_addresses: [BRAND.supportEmail],
          subject: `[Website form] ${subject}`, text_body: text, snippet: `${data.name}: ${data.message}`.slice(0, 160), read: false,
        });
      }
    } catch (e) {
      console.error("Lead inbox archive failed", e);
    }

    // 3. Keep the existing support alert; the owner's notification below is independent of Resend. The typed address
    //    appears in the body and is never a recipient or reply address, so neither the app nor an auto-reply
    //    on the receiving side can be made to email an address a visitor chose.
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
<p style="color:#555;margin:0 0 12px">${esc(kind)} from the Ʒʙɪ website</p>
<table style="border-collapse:collapse;margin-bottom:16px">
<tr><td style="padding:2px 12px 2px 0;color:#555">Name</td><td>${esc(data.name)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#555">Email</td><td><a href="mailto:${esc(data.email)}">${esc(data.email)}</a></td></tr>
${data.company ? `<tr><td style="padding:2px 12px 2px 0;color:#555">Company</td><td>${esc(data.company)}</td></tr>` : ""}
</table>
<div style="white-space:pre-wrap;border-left:3px solid #35D9E8;padding-left:12px">${esc(data.message)}</div>
<p style="color:#888;font-size:12px;margin-top:16px">Sent through the public website form. The name and address above were typed by the visitor and are not verified; use the address above to answer.</p></div>`;
    try {
      const { resendFetch } = await import("@/lib/resend.server");
      await resendFetch("/emails", {
        method: "POST",
        headers: { "Idempotency-Key": `lead-${lead.id}` },
        body: JSON.stringify({
          from: `Ʒʙɪ Leads <${BRAND.systemEmail}>`,
          to: [BRAND.supportEmail],
          subject,
          text,
          html,
        }),
      });
    } catch (e) {
      console.error("Lead email alert failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    }
    // 4. Notify only the project's owner, without requiring a verified sending domain.
    // No visitor-controlled recipient, subject or reply address; quotas and the honeypot above still apply.
    const { notifyOwner } = await import("@lovable.dev/email-js");
    const ownerResult = await notifyOwner(
      { subject: source === "contact" ? "New website inquiry" : "New website integration inquiry", text },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `inquiry-owner-${lead.id}` },
    );
    await supabaseAdmin.from("leads").update({
      email_sent: ownerResult.sent,
      email_error: ownerResult.sent ? null : `owner notification: ${ownerResult.reason}`,
    }).eq("id", lead.id);

    return { ok: true as const };
  });
