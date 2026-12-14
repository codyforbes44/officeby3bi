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

export const Route = createFileRoute("/api/public/inbound")({
  staticData: { sitemap: false },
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

        let event: any;
        try { event = JSON.parse(body); } catch { return new Response("Bad request", { status: 400 }); }
        const { INBOUND_LIMITS, parseAddr, vetAttachment } = await import("@/lib/inbound.server");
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
        let headers: Record<string, string> = {};
        if (d.email_id) {
          try {
            const { resendFetch } = await import("@/lib/resend.server");
            const full = await resendFetch<{ html?: string; text?: string; headers?: Record<string, string> }>(`/emails/receiving/${d.email_id}`);
            if (!html && !text) {
              html = full.html ?? null;
              text = full.text ?? null;
            }
            for (const [k, v] of Object.entries(full.headers ?? {})) headers[k.toLowerCase()] = String(v);
          } catch (e) {
            console.error("Failed to fetch inbound details", e);
          }
        }
        const hdr = (k: string) => headers[k] ?? "";
        const virus = /^fail/i.test(hdr("x-ses-virus-verdict"));
        const spamVerdict = /^fail/i.test(hdr("x-ses-spam-verdict"));
        const auth = hdr("authentication-results").toLowerCase();
        const authFail = /dmarc=fail/.test(auth) || (/spf=fail/.test(auth) && /dkim=fail/.test(auth));
        const listUnsub = hdr("list-unsubscribe").slice(0, 2000) || null;
        const listUnsubPost = /one-click/i.test(hdr("list-unsubscribe-post"));
        const listId = hdr("list-id").slice(0, 500) || null;

        // Address fields are sender-written: bounded in count and parsed in linear time.
        const toList: string[] = (Array.isArray(d.to) ? d.to : [d.to]).filter(Boolean).slice(0, INBOUND_LIMITS.maxRecipients).map((t: unknown) => parseAddr(t).address);
        const ccList: string[] = (Array.isArray(d.cc) ? d.cc : []).slice(0, INBOUND_LIMITS.maxRecipients).map((t: unknown) => parseAddr(t).address);
        const from = parseAddr(String(d.from ?? ""));

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const recipients = [...toList, ...ccList];
        const { data: direct } = await supabaseAdmin
          .from("mailboxes")
          .select("id, owner_id, address")
          .in("address", recipients);
        const { data: aliased } = await supabaseAdmin
          .from("mailbox_aliases")
          .select("id, mailboxes(id, owner_id, address)")
          .in("address", recipients);
        const byId = new Map<string, { id: string; owner_id: string; alias_id?: string | null }>();
        for (const mb of direct ?? []) byId.set(mb.id, { ...mb, alias_id: null });
        for (const a of aliased ?? []) {
          const mb = (a as any).mailboxes;
          // Delivered via an alias (only when the real address wasn't also a recipient).
          if (mb && !byId.has(mb.id)) byId.set(mb.id, { ...mb, alias_id: (a as any).id });
        }
        const boxes = [...byId.values()];

        const snippet = (text ?? html?.replace(/<[^>]+>/g, " ") ?? "").replace(/\s+/g, " ").trim().slice(0, 160);

        // Spam routing per owner: allow > block > virus > spam verdict > failed authentication > inbox.
        const owners = [...new Set(boxes.map((b) => b.owner_id))];
        const { data: rules } = owners.length
          ? await supabaseAdmin.from("sender_rules").select("owner_id,pattern,kind").in("owner_id", owners)
          : { data: [] as { owner_id: string; pattern: string; kind: string }[] };
        const fromDomain = "@" + (from.address.split("@")[1] ?? "");
        function verdict(ownerId: string): string | null {
          const mine = (rules ?? []).filter((r) => r.owner_id === ownerId && (r.pattern === from.address || r.pattern === fromDomain));
          if (mine.some((r) => r.kind === "allow")) return null;
          if (mine.some((r) => r.kind === "block")) return "blocked";
          if (virus) return "virus";
          if (spamVerdict) return "spam";
          if (authFail) return "auth";
          return null;
        }

        // Download attachments once; stored per owner below.
        // Each file is checked by its content: programs are refused, anything that could carry active
        // content is kept only as an opaque download, and the sender's name and type are never trusted.
        type Att = { filename: string; content_type: string; bytes: Uint8Array };
        const atts: Att[] = [];
        if (boxes.length && d.email_id && (Array.isArray(d.attachments) ? d.attachments.length : true)) {
          try {
            const { resendFetch } = await import("@/lib/resend.server");
            const list = await resendFetch<{ data?: { filename?: string; content_type?: string; download_url?: string }[] }>(
              `/emails/receiving/${d.email_id}/attachments`,
            );
            let total = 0;
            for (const a of (list.data ?? []).slice(0, INBOUND_LIMITS.maxFiles)) {
              if (!a.download_url) continue;
              const r = await fetch(a.download_url);
              if (!r.ok) continue;
              if (Number(r.headers.get("content-length") ?? 0) > INBOUND_LIMITS.maxFileBytes) { console.error("Inbound attachment refused: too_large"); continue; }
              const bytes = new Uint8Array(await r.arrayBuffer());
              const vetted = vetAttachment({ filename: a.filename, declaredType: a.content_type, bytes });
              if (!vetted.ok) { console.error(`Inbound attachment refused: ${vetted.reason}`); continue; }
              if (total + bytes.byteLength > INBOUND_LIMITS.maxTotalBytes) { console.error("Inbound attachment refused: total_too_large"); break; }
              total += bytes.byteLength;
              atts.push({ filename: vetted.filename, content_type: vetted.contentType, bytes });
            }
          } catch (e) {
            console.error("Failed to fetch inbound attachments", e);
          }
        }

        for (const mb of boxes) {
          const spamReason = verdict(mb.owner_id);
          const { data: row } = await supabaseAdmin
            .from("emails")
            .insert({
              owner_id: mb.owner_id,
              mailbox_id: mb.id,
              folder: spamReason ? "spam" : "inbox",
              spam_reason: spamReason,
              list_unsubscribe: listUnsub,
              list_unsubscribe_post: listUnsubPost,
              list_id: listId,
              from_address: from.address,
              from_name: from.name,
              to_addresses: toList,
              cc_addresses: ccList,
              subject: String(d.subject ?? "(no subject)").slice(0, 998),
              html,
              text_body: text,
              snippet,
              message_id: d.message_id ?? d.email_id ?? null,
              alias_id: mb.alias_id ?? null,
            })
            .select("id")
            .single();
          if (!row) continue;
          if (spamReason === "virus") continue; // never store files from infected mail
          for (const a of atts) {
            // Stored under a generated name in the private bucket; the sender's filename is only a label.
            const path = `${mb.owner_id}/inbound/${row.id}/${crypto.randomUUID()}`;
            const { error } = await supabaseAdmin.storage
              .from("attachments")
              .upload(path, a.bytes, { contentType: a.content_type });
            if (error) {
              console.error("Attachment upload failed");
              continue;
            }
            await supabaseAdmin.from("email_attachments").insert({
              email_id: row.id,
              owner_id: mb.owner_id,
              filename: a.filename,
              content_type: a.content_type,
              size: a.bytes.byteLength,
              storage_path: path,
            });
          }
        }
        return new Response("ok");
      },
    },
  },
});
