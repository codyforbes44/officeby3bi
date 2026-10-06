import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const INBOX = "c@3bi.io";
const ALERT_COPY = "codyforbes@gmail.com";
const hits = new Map<string, number[]>();

/** Public: drops an integration request straight into the c@3bi.io inbox (no outbound send, so it can't bounce). */
export const submitInquiry = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().email().max(254),
      company: z.string().trim().max(160).optional(),
      message: z.string().trim().min(10).max(4000),
      website: z.string().max(0).optional(), // honeypot
      source: z.enum(["integrations", "contact"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anon";
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
    if (recent.length >= 5) throw new Error("Too many requests — please try again later.");
    hits.set(ip, [...recent, now]);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: mb, error } = await supabaseAdmin.from("mailboxes").select("id, owner_id, address").eq("address", INBOX).maybeSingle();
    if (error || !mb) throw new Error("Couldn't deliver your request right now. Please email c@3bi.io.");

    const text = [
      data.source === "contact" ? `New message from the 3ʙɪ Contact page` : `New integration request from the 3ʙɪ integrations page`,
      ``,
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      data.company ? `Company: ${data.company}` : null,
      ``,
      data.message,
    ].filter((l) => l !== null).join("\n");

    const { error: insErr } = await supabaseAdmin.from("emails").insert({
      owner_id: mb.owner_id, mailbox_id: mb.id, folder: "inbox",
      from_address: data.email, from_name: data.name, to_addresses: [mb.address],
      subject: `${data.source === "contact" ? "Contact message" : "Integration request"}: ${data.company || data.name}`,
      text_body: text, snippet: data.message.slice(0, 160), read: false,
    });
    if (insErr) throw new Error("Couldn't deliver your request right now. Please email c@3bi.io.");

    // Copy to the owner's Gmail for an instant alert; never fail the submission if this doesn't send.
    try {
      const { resendFetch } = await import("@/lib/resend.server");
      await resendFetch("/emails", {
        method: "POST",
        body: JSON.stringify({
          from: "3ʙɪ Forms <c@3bi.io>",
          to: [ALERT_COPY],
          reply_to: data.email,
          subject: `${data.source === "contact" ? "Contact message" : "Integration request"}: ${data.company || data.name}`,
          text,
        }),
      });
    } catch (e) {
      console.error("Inquiry alert copy failed", e);
    }
    return { ok: true as const };
  });
