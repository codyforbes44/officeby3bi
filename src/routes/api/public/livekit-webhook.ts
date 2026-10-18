import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { finalizeMeeting } from "@/lib/meet.finalize.server";

/**
 * LiveKit webhook: room_finished, participant_left and egress_ended (recording
 * finished). Auth = LiveKit's Authorization header "<api_key>:<hmac(body)>"; a
 * mismatch returns 401 before any processing.
 */

export const Route = createFileRoute("/api/public/livekit-webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text();
        const sig = request.headers.get("Authorization") ?? "";
        const [keyPart, sigPart] = sig.split(":");
        const secret = process.env["LIVEKIT_API_SECRET"] ?? "";
        const apiKey = process.env["LIVEKIT_API_KEY"] ?? "";
        if (!secret || !apiKey || keyPart !== apiKey || !sigPart) return new Response("Invalid signature", { status: 401 });
        const expected = createHmac("sha256", secret).update(body).digest();
        const given = Buffer.from(sigPart, "base64");
        if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response("Invalid signature", { status: 401 });

        const ev = JSON.parse(body) as {
          event: string; room?: { name?: string }; participant?: { identity?: string }; egress?: { egress_id?: string; file_results?: { filename?: string; download_url?: string; size?: string }[] };
        };
        const room = ev.room?.name;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const db = supabaseAdmin;

        try {
          if (ev.event === "room_finished" && room) {
            const { data: meeting } = await db.from("meetings").select("id").eq("code", room).maybeSingle();
            if (meeting) await finalizeMeeting(meeting.id);
            return new Response("ok");
          }

          if (ev.event === "participant_left" && room && ev.participant?.identity) {
            const { data: meeting } = await db.from("meetings").select("id").eq("code", room).maybeSingle();
            if (meeting) {
              await db.from("meeting_participants").update({ status: "left" }).eq("meeting_id", meeting.id).eq("identity", ev.participant.identity);
            }
            return new Response("ok");
          }

          if (ev.event === "egress_ended" && ev.egress?.egress_id) {
            const { data: rec } = await db.from("meeting_recordings").select("id,meeting_id,owner_id,egress_id,status").eq("egress_id", ev.egress.egress_id).maybeSingle();
            if (!rec || rec.status === "copied") return new Response("ok");
            await db.from("meeting_recordings").update({ status: "processed", ended_at: new Date().toISOString() }).eq("id", rec.id);
            const file = ev.egress.file_results?.[0];
            if (!file?.download_url) return new Response("ok");

            // Fetch the finished file and place it in the host's Drive ("Meet Recordings" folder).
            const res = await fetch(file.download_url);
            if (!res.ok) return new Response("ok");
            const bytes = new Uint8Array(await res.arrayBuffer());
            const itemId = crypto.randomUUID();
            let parentId: string | null = null;
            const { data: folder } = await db.from("drive_items").select("id")
              .eq("owner_id", rec.owner_id).eq("name", "Meet Recordings").eq("kind", "folder").is("parent_id", null).maybeSingle();
            if (folder) parentId = folder.id;
            else {
              const { data: created } = await db.from("drive_items").insert({
                name: "Meet Recordings", kind: "folder", owner_id: rec.owner_id, created_by: rec.owner_id, parent_id: null,
              }).select("id").single();
              parentId = created?.id ?? null;
            }
            const name = file.filename?.split("/").pop() ?? `${rec.egress_id}.mp4`;
            await db.from("drive_items").insert({
              id: itemId, name, kind: "file", owner_id: rec.owner_id, created_by: rec.owner_id, parent_id: parentId,
              size: bytes.byteLength, mime: "video/mp4", storage_path: `${rec.owner_id}/${itemId}`,
            });
            const { error: upErr } = await db.storage.from("drive").upload(`${rec.owner_id}/${itemId}`, bytes, {
              contentType: "video/mp4", upsert: true,
            });
            if (upErr) console.error("Drive upload failed:", upErr.message);
            await db.from("meeting_recordings").update({ status: "copied", drive_item_id: itemId }).eq("id", rec.id);
            return new Response("ok");
          }
          return new Response("ok");
        } catch (e) {
          console.error("livekit webhook error:", e instanceof Error ? e.message : e);
          return new Response("ok");
        }
      },
    },
  },
});
