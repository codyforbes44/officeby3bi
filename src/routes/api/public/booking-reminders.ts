import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "crypto";

export const Route = createFileRoute("/api/public/booking-reminders")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const bs = await import("@/lib/booking.server");
        const db = await bs.admin();
        const given = request.headers.get("x-job-token") ?? "";
        const { data: tok } = await db.from("internal_job_tokens").select("token").eq("name", "booking_reminders").maybeSingle();
        const h = (s: string) => createHash("sha256").update(s).digest();
        if (!tok || !given || !timingSafeEqual(h(given), h(tok.token))) return new Response("Unauthorized", { status: 401 });

        // The same hourly run stops any meeting recording that has passed the time limit.
        try {
          const { stopOverlongRecordings } = await import("@/lib/meet-recording.server");
          await stopOverlongRecordings(db);
        } catch {
          console.error("Recording time-limit sweep failed");
        }

        const now = Date.now();
        const { data: due } = await db.from("bookings").select("*")
          .eq("status", "confirmed").is("reminder_sent_at", null)
          .gt("start_at", new Date(now + 2 * 3600_000).toISOString())
          .lte("start_at", new Date(now + 25 * 3600_000).toISOString())
          .limit(200);
        let sent = 0;
        for (const b of due ?? []) {
          // Mark first so an overlapping run can't double-send.
          const { data: claimed } = await db.from("bookings").update({ reminder_sent_at: new Date().toISOString() })
            .eq("id", b.id).is("reminder_sent_at", null).select("id");
          if (!claimed?.length) continue;
          const { data: page } = await db.from("booking_pages").select("*").eq("id", b.page_id).single();
          const { data: type } = b.event_type_id ? await db.from("booking_event_types").select("*").eq("id", b.event_type_id).maybeSingle() : { data: null };
          if (!page) continue;
          const name = type?.name ?? "Meeting";
          const start = new Date(b.start_at);
          const loc = type ? bs.locationText(type as any) : "";
          try {
            await bs.sendFromPage(page as any, b.guest_email, `Reminder: ${name} — ${bs.whenText(start, b.time_zone)}`,
              `Hi ${b.guest_name},\n\nA reminder of your ${name} with ${page.name}:\n${bs.whenText(start, b.time_zone)}${loc ? `\n${loc}` : ""}\n\n— ${page.name}`);
            await bs.noticeToOwner(page as any, b.guest_name, b.guest_email, `Reminder: ${name} with ${b.guest_name}`,
              `Coming up: ${name} with ${b.guest_name} <${b.guest_email}> on ${bs.whenText(start, page.time_zone)}.`);
            sent++;
          } catch (e) {
            console.error("Reminder failed", b.id, e);
          }
        }
        return Response.json({ sent });
      },
    },
  },
});
