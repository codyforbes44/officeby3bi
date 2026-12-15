import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { finalizeMeeting } from "@/lib/meet.finalize.server";

/**
 * LiveKit webhook: room_finished, participant_joined (a guest the host removed is
 * dropped again), participant_left and egress_ended (recording finished). Auth = LiveKit's Authorization header "<api_key>:<hmac(body)>"; a
 * mismatch returns 401 before any processing. Oversized bodies are refused unread.
 */

export const Route = createFileRoute("/api/public/livekit-webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (Number(request.headers.get("content-length") ?? 0) > 1_000_000) return new Response("Too large", { status: 413 });
        const body = await request.text();
        if (body.length > 1_000_000) return new Response("Too large", { status: 413 });
        const sig = request.headers.get("Authorization") ?? "";
        const [keyPart, sigPart] = sig.split(":");
        const secret = process.env["LIVEKIT_API_SECRET"] ?? "";
        const apiKey = process.env["LIVEKIT_API_KEY"] ?? "";
        if (!secret || !apiKey || keyPart !== apiKey || !sigPart) return new Response("Invalid signature", { status: 401 });
        const expected = createHmac("sha256", secret).update(body).digest();
        const given = Buffer.from(sigPart, "base64");
        if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response("Invalid signature", { status: 401 });

        const ev = JSON.parse(body) as {
          event: string; room?: { name?: string }; participant?: { identity?: string }; egress?: { egress_id?: string; file_results?: { filename?: string; download_url?: string; size?: string | number }[] };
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

          if (ev.event === "participant_joined" && room && ev.participant?.identity) {
            // A pass can't be recalled once issued, so a removed guest who comes back on an old one is dropped here.
            const { seatClosed } = await import("@/lib/meet-join.server");
            if (await seatClosed(db, room, ev.participant.identity)) {
              const { removeParticipant } = await import("@/lib/meet.server");
              await removeParticipant(room, ev.participant.identity);
              return new Response("ok");
            }
          }

          if (ev.event === "participant_left" && room && ev.participant?.identity) {
            const { data: meeting } = await db.from("meetings").select("id").eq("code", room).maybeSingle();
            if (meeting) {
              // A seat the host closed stays closed: leaving (or being dropped) must not reopen it.
              await db.from("meeting_participants").update({ status: "left" }).eq("meeting_id", meeting.id).eq("identity", ev.participant.identity).neq("status", "denied");
            }
            return new Response("ok");
          }

          if (ev.event === "egress_ended" && ev.egress?.egress_id) {
            // Size, type, ownership and storage limits are applied in meet-recording.server.ts; the file is streamed, never buffered.
            const { saveFinishedRecording } = await import("@/lib/meet-recording.server");
            const outcome = await saveFinishedRecording(db, ev.egress);
            if (outcome === "rejected" || outcome === "failed") console.error(`Recording not saved: ${outcome}`);
            return new Response("ok");
          }
          // Any other event from a live room is a chance to stop a recording that has run past the time limit.
          if (room) {
            const { data: meeting } = await db.from("meetings").select("id").eq("code", room).maybeSingle();
            if (meeting) {
              const { stopOverlongRecordings } = await import("@/lib/meet-recording.server");
              await stopOverlongRecordings(db, { meetingId: meeting.id });
            }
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
