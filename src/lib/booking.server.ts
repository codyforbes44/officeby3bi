import { addDays, addMinutes, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { createHash, randomBytes } from "crypto";
import { resendFetch } from "./resend.server";
import { canSendFrom } from "./mail-domains.server";
import { occurrences } from "./recurrence";

/** Links in booking emails. calendar.3bi.io serves the same app once its domain is connected. */
export const BOOKING_BASE_URL = "https://3bi.io";

export type Page = {
  id: string; owner_id: string; slug: string; name: string; description: string; color: string;
  time_zone: string; mailbox_id: string | null; active: boolean;
};
export type EventType = {
  id: string; page_id: string; slug: string; name: string; description: string; duration_min: number;
  location_kind: string; location_detail: string; buffer_min: number; min_notice_min: number;
  max_days_ahead: number; daily_limit: number | null; questions: unknown; active: boolean;
};
type Rule = { weekday: number | null; on_date: string | null; start_time: string | null; end_time: string | null };

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const newToken = () => randomBytes(24).toString("hex");

export async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function loadPageAndType(slug: string, typeSlug?: string) {
  const db = await admin();
  const { data: page } = await db.from("booking_pages").select("*").eq("slug", slug).eq("active", true).maybeSingle();
  if (!page) return null;
  const { data: types } = await db.from("booking_event_types").select("*").eq("page_id", page.id).eq("active", true).order("duration_min");
  const type = typeSlug ? (types ?? []).find((t) => t.slug === typeSlug) ?? null : null;
  return { page: page as Page, types: (types ?? []) as EventType[], type: type as EventType | null };
}

/** Busy intervals for the owner (confirmed bookings + timed calendar events incl. repeats). Never leaves the server. */
async function busyFor(ownerId: string, from: Date, to: Date, ignoreBookingId?: string) {
  const db = await admin();
  const busy: [number, number][] = [];
  const { data: bookings } = await db
    .from("bookings").select("id,start_at,end_at")
    .eq("owner_id", ownerId).eq("status", "confirmed")
    .lt("start_at", to.toISOString()).gt("end_at", from.toISOString());
  for (const b of bookings ?? []) if (b.id !== ignoreBookingId) busy.push([+new Date(b.start_at), +new Date(b.end_at)]);
  const { data: events } = await db
    .from("calendar_events").select("start_at,end_at,rrule")
    .eq("owner_id", ownerId).eq("all_day", false).is("booking_id", null)
    .or(`rrule.not.is.null,and(start_at.lt.${to.toISOString()},end_at.gt.${from.toISOString()})`);
  for (const e of events ?? []) {
    const s = new Date(e.start_at), en = new Date(e.end_at), dur = +en - +s;
    for (const o of occurrences(s, en, e.rrule, from, to)) busy.push([+o, +o + dur]);
  }
  return busy;
}

/** Open start times grouped by date (page time zone), for dates from..to inclusive (yyyy-MM-dd). */
export async function computeSlots(page: Page, type: EventType, fromDate: string, toDate: string, ignoreBookingId?: string) {
  const db = await admin();
  const { data: rulesData } = await db.from("availability_rules").select("weekday,on_date,start_time,end_time").eq("page_id", page.id);
  const rules = (rulesData ?? []) as Rule[];
  const tz = page.time_zone;
  const now = Date.now();
  const earliest = now + type.min_notice_min * 60_000;
  const latest = now + type.max_days_ahead * 86_400_000;
  const rangeStart = fromZonedTime(`${fromDate}T00:00:00`, tz);
  const rangeEnd = fromZonedTime(`${format(addDays(new Date(`${toDate}T12:00:00Z`), 1), "yyyy-MM-dd")}T00:00:00`, tz);
  const pad = type.buffer_min * 60_000;
  const busy = await busyFor(page.owner_id, new Date(+rangeStart - 86_400_000), new Date(+rangeEnd + 86_400_000), ignoreBookingId);

  let perDay = new Map<string, number>();
  if (type.daily_limit) {
    const { data: same } = await db.from("bookings").select("id,start_at")
      .eq("event_type_id", type.id).eq("status", "confirmed")
      .gte("start_at", rangeStart.toISOString()).lt("start_at", rangeEnd.toISOString());
    for (const b of same ?? []) {
      if (b.id === ignoreBookingId) continue;
      const d = formatInTimeZone(new Date(b.start_at), tz, "yyyy-MM-dd");
      perDay.set(d, (perDay.get(d) ?? 0) + 1);
    }
  }

  const out: Record<string, string[]> = {};
  const step = Math.min(type.duration_min, 30) * 60_000;
  const dur = type.duration_min * 60_000;
  for (let d = new Date(`${fromDate}T12:00:00Z`); format(d, "yyyy-MM-dd") <= toDate; d = addDays(d, 1)) {
    const day = format(d, "yyyy-MM-dd");
    const weekday = d.getUTCDay();
    const overrides = rules.filter((r) => r.on_date === day);
    const windows = overrides.length ? overrides.filter((r) => r.start_time) : rules.filter((r) => r.weekday === weekday);
    if (type.daily_limit && (perDay.get(day) ?? 0) >= type.daily_limit) continue;
    const slots: string[] = [];
    for (const w of windows) {
      const ws = +fromZonedTime(`${day}T${w.start_time}`, tz);
      const we = +fromZonedTime(`${day}T${w.end_time}`, tz);
      for (let s = ws; s + dur <= we; s += step) {
        if (s < earliest || s > latest) continue;
        const e = s + dur;
        if (busy.some(([bs, be]) => bs < e + pad && be > s - pad)) continue;
        slots.push(new Date(s).toISOString());
      }
    }
    if (slots.length) out[day] = [...new Set(slots)].sort();
  }
  return out;
}

export function whenText(start: Date, tz: string) {
  return formatInTimeZone(start, tz, "EEEE, MMMM d, yyyy 'at' h:mm a (zzz)");
}

export function locationText(t: Pick<EventType, "location_kind" | "location_detail">) {
  const label = { phone: "Phone call", in_person: "In person", video: "Video call", none: "" }[t.location_kind] ?? "";
  return [label, t.location_detail].filter(Boolean).join(" — ");
}

function icsDate(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
const icsEsc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export function buildIcs(o: { uid: string; start: Date; end: Date; title: string; description: string; location: string; organizer: string; attendee: string; cancel?: boolean; sequence?: number }) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//3bi//Calendar//EN", `METHOD:${o.cancel ? "CANCEL" : "REQUEST"}`,
    "BEGIN:VEVENT", `UID:${o.uid}@3bi.io`, `DTSTAMP:${icsDate(new Date())}`, `SEQUENCE:${o.sequence ?? 0}`,
    `DTSTART:${icsDate(o.start)}`, `DTEND:${icsDate(o.end)}`, `SUMMARY:${icsEsc(o.title)}`,
    `DESCRIPTION:${icsEsc(o.description)}`, `LOCATION:${icsEsc(o.location)}`,
    `ORGANIZER:mailto:${o.organizer}`, `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=FALSE:mailto:${o.attendee}`,
    `STATUS:${o.cancel ? "CANCELLED" : "CONFIRMED"}`, "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

/** Sends from the booking page's own mailbox and keeps a copy in the owner's Sent folder. */
export async function sendFromPage(page: Page, to: string, subject: string, text: string, ics?: { content: string; cancel?: boolean }) {
  if (!page.mailbox_id) return { sent: false, reason: "no_mailbox" as const };
  const db = await admin();
  const { data: mb } = await db.from("mailboxes").select("id,address,display_name,owner_id,domain_id")
    .eq("id", page.mailbox_id).eq("owner_id", page.owner_id).maybeSingle();
  if (!mb || !(await canSendFrom(mb.domain_id, mb.address))) return { sent: false, reason: "domain_not_ready" as const };
  const from = `${mb.display_name || page.name} <${mb.address}>`;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<div style="font-family:sans-serif;white-space:pre-wrap;line-height:1.5">${esc(text)}</div>`;
  const sent = await resendFetch<{ id: string }>("/emails", {
    method: "POST",
    body: JSON.stringify({
      from, to: [to], subject, text, html,
      attachments: ics ? [{ filename: ics.cancel ? "cancel.ics" : "invite.ics", content: Buffer.from(ics.content).toString("base64"), content_type: `text/calendar; method=${ics.cancel ? "CANCEL" : "REQUEST"}` }] : undefined,
    }),
  });
  await db.from("emails").insert({
    owner_id: page.owner_id, mailbox_id: mb.id, folder: "sent", from_address: mb.address, from_name: mb.display_name,
    to_addresses: [to], subject, text_body: text, html, snippet: text.slice(0, 160), read: true, message_id: sent.id,
  });
  return { sent: true as const, from: mb.address as string };
}

/** Drops a notice into the owner's 3ʙɪ Mail inbox (shows live with alerts). */
export async function noticeToOwner(page: Page, fromName: string, fromAddress: string, subject: string, text: string) {
  const db = await admin();
  await db.from("emails").insert({
    owner_id: page.owner_id, mailbox_id: page.mailbox_id, folder: "inbox", from_address: fromAddress, from_name: fromName,
    to_addresses: [], subject, text_body: text, snippet: text.slice(0, 160), read: false,
  });
}

export { addMinutes };
