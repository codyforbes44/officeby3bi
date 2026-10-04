import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";

// Resend signs webhooks with Svix: HMAC-SHA256 over `${id}.${timestamp}.${body}`.
function verifySvix(secret: string, id: string, ts: string, body: string, sigHeader: string) {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest();
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  return sigHeader.split(" ").some((part) => {
    const [, sig] = part.split(",");
    if (!sig) return false;
    const got = Buffer.from(sig, "base64");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

function parseAddr(s: string) {
  const m = s.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/);
  return m ? { name: (m[1] ?? "").trim() || null, address: (m[2] ?? "").trim().toLowerCase() } : { name: null, address: s.trim().toLowerCase() };
}

export const Route = createFileRoute("/api/public/inbound")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["RESEND_WEBHOOK_SECRET"];
        if (!secret) return new Response("Not configured", { status: 503 });
        const body = await request.text();
        const ok = verifySvix(
          secret,
          request.headers.get("svix-id") ?? "",
          request.headers.get("svix-timestamp") ?? "0",
          body,
          request.headers.get("svix-signature") ?? "",
        );
        if (!ok) return new Response("Invalid signature", { status: 401 });

        const event = JSON.parse(body);
        const STATUS: Record<string, string> = {
          "email.delivered": "delivered",
          "email.bounced": "bounced",
          "email.failed": "failed",
          "email.complained": "complained",
        };
        if (STATUS[event.type]) {
          const emailId = event.data?.email_id;
          if (typeof emailId === "string" && emailId) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            await supabaseAdmin
              .from("emails")
              .update({ delivery_status: STATUS[event.type] ?? null })
              .eq("folder", "sent")
              .eq("message_id", emailId);
          }
          return new Response("ok");
        }
        if (event.type !== "email.received") return new Response("ignored");
        const d = event.data ?? {};

        let html: string | null = d.html ?? null;
        let text: string | null = d.text ?? null;
        if (!html && !text && d.email_id) {
          try {
            const { resendFetch } = await import("@/lib/resend.server");
            const full = await resendFetch<{ html?: string; text?: string }>(`/emails/receiving/${d.email_id}`);
            html = full.html ?? null;
            text = full.text ?? null;
          } catch (e) {
            console.error("Failed to fetch inbound body", e);
          }
        }

        const toList: string[] = (Array.isArray(d.to) ? d.to : [d.to]).filter(Boolean).map((t: string) => parseAddr(t).address);
        const ccList: string[] = (Array.isArray(d.cc) ? d.cc : []).map((t: string) => parseAddr(t).address);
        const from = parseAddr(String(d.from ?? ""));

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const recipients = [...toList, ...ccList];
        const { data: direct } = await supabaseAdmin
          .from("mailboxes")
          .select("id, owner_id, address")
          .in("address", recipients);
        const { data: aliased } = await supabaseAdmin
          .from("mailbox_aliases")
          .select("mailboxes(id, owner_id, address)")
          .in("address", recipients);
        const byId = new Map<string, { id: string; owner_id: string }>();
        for (const mb of direct ?? []) byId.set(mb.id, mb);
        for (const a of aliased ?? []) {
          const mb = (a as any).mailboxes;
          if (mb) byId.set(mb.id, mb);
        }
        const boxes = [...byId.values()];

        const snippet = (text ?? html?.replace(/<[^>]+>/g, " ") ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
        for (const mb of boxes) {
          await supabaseAdmin.from("emails").insert({
            owner_id: mb.owner_id,
            mailbox_id: mb.id,
            folder: "inbox",
            from_address: from.address,
            from_name: from.name,
            to_addresses: toList,
            cc_addresses: ccList,
            subject: String(d.subject ?? "(no subject)").slice(0, 998),
            html,
            text_body: text,
            snippet,
            message_id: d.message_id ?? d.email_id ?? null,
          });
        }
        return new Response("ok");
      },
    },
  },
});
