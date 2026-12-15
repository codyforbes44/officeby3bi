import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isoDateTime } from "./iso-datetime";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const slug = z.string().regex(/^[a-z0-9-]{1,40}$/);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const token = z.string().regex(/^[a-f0-9]{48}$/);

export type PublicQuestion = { id: string; label: string; required: boolean };

function questionsOf(q: unknown): PublicQuestion[] {
  if (!Array.isArray(q)) return [];
  return q.filter((x) => x && typeof x.id === "string" && typeof x.label === "string").map((x) => ({ id: x.id, label: x.label, required: !!x.required }));
}

/** Public: page info + active meeting types. Only public fields. */
export const getBookingPage = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug }).parse(d))
  .handler(async ({ data }) => {
    const { loadPageAndType, locationText } = await import("./booking.server");
    const r = await loadPageAndType(data.slug);
    if (!r) return null;
    return {
      name: r.page.name, slug: r.page.slug, description: r.page.description, color: r.page.color, timeZone: r.page.time_zone,
      types: r.types.map((t) => ({ slug: t.slug, name: t.name, description: t.description, duration: t.duration_min, location: locationText(t), address: t.location_kind === "in_person" ? t.location_detail : "", questions: questionsOf(t.questions) })),
    };
  });

/** Only geocode a published in-person meeting type, never a caller-supplied address. */
export const bookingPlaceFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ page: slug, type: slug }).strict().parse(d))
  .handler(async ({ data }): Promise<{ lat: number; lng: number } | null> => {
    const { guardPublic, PUBLIC_LIMITS } = await import("./quota.server");
    await guardPublic("bookingMap", PUBLIC_LIMITS.bookingMap);
    const { loadPageAndType } = await import("./booking.server");
    const r = await loadPageAndType(data.page, data.type);
    if (!r?.type || r.type.location_kind !== "in_person" || !r.type.location_detail.trim()) return null;
    const { mapboxServer } = await import("./maps.server");
    const result = await mapboxServer("/search/searchbox/v1/forward", { q: r.type.location_detail, limit: "1", types: "poi,address,place,street,neighborhood,postcode" });
    const coords = result.features?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) return null;
    return { lng: coords[0], lat: coords[1] };
  });

/** Public: open start times only — never event details. */
export const getOpenSlots = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug, type: slug, from: day, to: day, token: token.optional() }).parse(d))
  .handler(async ({ data }) => {
    const { loadPageAndType, computeSlots, admin, hashToken } = await import("./booking.server");
    const r = await loadPageAndType(data.slug, data.type);
    if (!r?.type) return {};
    const span = (Date.parse(data.to) - Date.parse(data.from)) / 86_400_000;
    if (span < 0 || span > 42) throw new Error("Pick a shorter date range.");
    let ignore: string | undefined;
    if (data.token) {
      const { data: b } = await (await admin()).from("bookings").select("id").eq("manage_token_hash", hashToken(data.token)).maybeSingle();
      ignore = b?.id;
    }
    return computeSlots(r.page, r.type, data.from, data.to, ignore);
  });

const bookingInput = z.object({
  slug, type: slug,
  start: isoDateTime(),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  answers: z.record(z.string().max(80), z.string().max(1000)).default({}),
  timeZone: z.string().max(64).default("UTC"),
});

async function assertSlotOpen(page: any, type: any, start: Date, ignore?: string) {
  const { computeSlots } = await import("./booking.server");
  const { formatInTimeZone } = await import("date-fns-tz");
  const d = formatInTimeZone(start, page.time_zone, "yyyy-MM-dd");
  const slots = await computeSlots(page, type, d, d, ignore);
  if (!(slots[d] ?? []).includes(start.toISOString())) throw new Error("That time was just taken. Please pick another.");
}

function friendly(e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("SLOT_TAKEN")) throw new Error("That time was just taken. Please pick another.");
  throw e instanceof Error ? e : new Error(msg);
}

/** Public: book a slot. Re-checks availability, then books atomically in the database. */
export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => bookingInput.parse(d))
  .handler(async ({ data }) => {
    // Requests are refused per caller only. The typed guest address is counted too, but that count
    // never refuses a booking (anyone could type someone else's address and use up their allowance):
    // past it, the booking goes through and only the confirmation email to that address is skipped,
    // so many callers still can't pile confirmations onto one inbox.
    const { guardPublic, withinNamedQuota, PUBLIC_LIMITS } = await import("./quota.server");
    try {
      await guardPublic("booking", PUBLIC_LIMITS.booking);
    } catch {
      throw new Error("Too many booking attempts. Please try again later.");
    }
    const bs = await import("./booking.server");
    const r = await bs.loadPageAndType(data.slug, data.type);
    if (!r?.type) throw new Error("This meeting type isn't available.");
    const { page, type } = r;
    const missing = questionsOf(type.questions).find((q) => q.required && !data.answers[q.id]?.trim());
    if (missing) throw new Error(`Please answer: ${missing.label}`);
    const start = new Date(data.start);
    const end = bs.addMinutes(start, type.duration_min);
    await assertSlotOpen(page, type, start);
    const tok = bs.newToken();
    const location = bs.locationText(type);
    const db = await bs.admin();
    const { data: id, error } = await db.rpc("create_booking", {
      _page_id: page.id, _event_type_id: type.id, _start: start.toISOString(), _end: end.toISOString(), _buffer_min: type.buffer_min,
      _guest_name: data.name, _guest_email: data.email, _guest_phone: data.phone || null as any, _notes: data.notes || null as any,
      _answers: data.answers, _time_zone: data.timeZone, _token_hash: bs.hashToken(tok),
      _title: `${type.name} with ${data.name}`, _location: location, _reschedule_of: null as any,
    });
    if (error) friendly(new Error(error.message));
    const manage = `${bs.BOOKING_BASE_URL}/booking/${tok}`;
    const guestWhen = bs.whenText(start, data.timeZone);
    const qs = questionsOf(type.questions).filter((q) => data.answers[q.id]).map((q) => `${q.label}: ${data.answers[q.id]}`);
    let meetLink = "";
    if ((type as { add_meet_link?: boolean }).add_meet_link) {
      const { newCode } = await import("./meet.server");
      const { data: meet } = await db.from("meetings").insert({
        owner_id: page.owner_id, code: newCode(), title: `${type.name} with ${data.name}`,
        scheduled_at: start.toISOString(), scheduled_end: end.toISOString(), waiting_room: false,
      }).select("code").single();
      if (meet) meetLink = `${bs.BOOKING_BASE_URL}/m/${meet.code}`;
    }
    const mayEmailGuest = await withinNamedQuota("booking_guest_mail", `guest:${data.email.trim().toLowerCase()}`, PUBLIC_LIMITS.bookingGuestMail);
    const mail = !mayEmailGuest ? { sent: false as const } : await bs.sendFromPage(page, data.email, `Confirmed: ${type.name} — ${guestWhen}`,
      `Hi ${data.name},\n\nYou're booked with ${page.name}.\n\n${type.name} (${type.duration_min} min)\n${guestWhen}${location ? `\n${location}` : ""}${type.location_kind === "in_person" && type.location_detail ? `\nDirections: ${bs.BOOKING_BASE_URL}/maps?to=${encodeURIComponent(type.location_detail)}` : ""}${meetLink ? `\nJoin the video meeting: ${meetLink}` : ""}\n\nNeed to change it? Cancel or reschedule here:\n${manage}\n\n— ${page.name}`,
      { content: bs.buildIcs({ uid: String(id), start, end, title: `${type.name} — ${page.name}`, description: `Manage: ${manage}${meetLink ? ` — Join video meeting: ${meetLink}` : ""}`, location: location || meetLink, organizer: "bookings@3bi.io", attendee: data.email }) },
    ).catch((e) => { console.error("Booking confirmation failed", e); return { sent: false as const }; });
    await bs.noticeToOwner(page, data.name, data.email, `New booking: ${type.name} — ${bs.whenText(start, page.time_zone)}`,
      `${data.name} <${data.email}>${data.phone ? `\nPhone: ${data.phone}` : ""}\n\n${type.name} (${type.duration_min} min)\n${bs.whenText(start, page.time_zone)}${meetLink ? `\nVideo meeting: ${meetLink}` : ""}${data.notes ? `\n\nNotes: ${data.notes}` : ""}${qs.length ? `\n\n${qs.join("\n")}` : ""}\n\nBooked through ${page.name}.`);
    return { ok: true, token: tok, emailed: mail.sent };
  });

async function bookingByToken(t: string) {
  const bs = await import("./booking.server");
  const db = await bs.admin();
  const { data: b } = await db.from("bookings").select("*").eq("manage_token_hash", bs.hashToken(t)).maybeSingle();
  if (!b) return null;
  const { data: page } = await db.from("booking_pages").select("*").eq("id", b.page_id).maybeSingle();
  const { data: type } = b.event_type_id ? await db.from("booking_event_types").select("*").eq("id", b.event_type_id).maybeSingle() : { data: null };
  return { b, page: page as any, type: type as any, bs };
}

/** Public (token-holder): view own booking. */
export const getManagedBooking = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const r = await bookingByToken(data.token);
    if (!r?.page) return null;
    return {
      status: r.b.status as string, start: r.b.start_at as string, end: r.b.end_at as string, guestName: r.b.guest_name as string,
      timeZone: r.b.time_zone as string, pageName: r.page.name as string, pageSlug: r.page.slug as string,
      typeName: (r.type?.name as string) ?? "Meeting", typeSlug: (r.type?.slug as string) ?? null,
      location: r.type ? r.bs.locationText(r.type) : "", past: Date.parse(r.b.start_at) < Date.now(),
    };
  });

async function doCancel(r: NonNullable<Awaited<ReturnType<typeof bookingByToken>>>, byOwner: boolean, message: string) {
  const { b, page, type, bs } = r;
  if (b.status !== "confirmed") return;
  const db = await bs.admin();
  await db.from("bookings").update({ status: "cancelled" }).eq("id", b.id);
  await db.from("calendar_events").delete().eq("booking_id", b.id);
  const start = new Date(b.start_at), end = new Date(b.end_at);
  const name = type?.name ?? "Meeting";
  await bs.sendFromPage(page, b.guest_email, `Cancelled: ${name} — ${bs.whenText(start, b.time_zone)}`,
    `Hi ${b.guest_name},\n\nYour ${name} with ${page.name} on ${bs.whenText(start, b.time_zone)} has been cancelled${byOwner ? ` by ${page.name}` : ""}.${message ? `\n\n${message}` : ""}\n\nBook a new time: ${bs.BOOKING_BASE_URL}/book/${page.slug}\n\n— ${page.name}`,
    { content: bs.buildIcs({ uid: b.id, start, end, title: name, description: "", location: "", organizer: "bookings@3bi.io", attendee: b.guest_email, cancel: true, sequence: 1 }), cancel: true },
  ).catch((e) => console.error("Cancel email failed", e));
  if (!byOwner) await bs.noticeToOwner(page, b.guest_name, b.guest_email, `Cancelled: ${name} — ${bs.whenText(start, page.time_zone)}`,
    `${b.guest_name} cancelled their ${name} on ${bs.whenText(start, page.time_zone)}.${message ? `\n\nReason: ${message}` : ""}`);
}

async function doReschedule(r: NonNullable<Awaited<ReturnType<typeof bookingByToken>>>, startIso: string, byOwner: boolean) {
  const { b, page, type, bs } = r;
  if (b.status !== "confirmed" || !type) throw new Error("This booking can't be rescheduled.");
  const start = new Date(startIso);
  const end = bs.addMinutes(start, type.duration_min);
  if (!byOwner) await assertSlotOpen(page, type, start, b.id);
  const db = await bs.admin();
  const { error } = await db.rpc("create_booking", {
    _page_id: page.id, _event_type_id: type.id, _start: start.toISOString(), _end: end.toISOString(), _buffer_min: type.buffer_min,
    _guest_name: b.guest_name, _guest_email: b.guest_email, _guest_phone: null as any, _notes: null as any, _answers: {},
    _time_zone: b.time_zone, _token_hash: b.manage_token_hash, _title: "", _location: "", _reschedule_of: b.id,
  });
  if (error) friendly(new Error(error.message));
  const location = bs.locationText(type);
  await bs.sendFromPage(page, b.guest_email, `Rescheduled: ${type.name} — ${bs.whenText(start, b.time_zone)}`,
    `Hi ${b.guest_name},\n\nYour ${type.name} with ${page.name} has moved to:\n${bs.whenText(start, b.time_zone)}${location ? `\n${location}` : ""}\n\n— ${page.name}`,
    { content: bs.buildIcs({ uid: b.id, start, end, title: `${type.name} — ${page.name}`, description: "", location, organizer: "bookings@3bi.io", attendee: b.guest_email, sequence: 2 }) },
  ).catch((e) => console.error("Reschedule email failed", e));
  if (!byOwner) await bs.noticeToOwner(page, b.guest_name, b.guest_email, `Rescheduled: ${type.name}`,
    `${b.guest_name} moved their ${type.name} from ${bs.whenText(new Date(b.start_at), page.time_zone)} to ${bs.whenText(start, page.time_zone)}.`);
}

export const cancelManagedBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, reason: z.string().trim().max(500).default("") }).parse(d))
  .handler(async ({ data }) => {
    const r = await bookingByToken(data.token);
    if (!r?.page) throw new Error("Booking not found.");
    await doCancel(r, false, data.reason);
    return { ok: true };
  });

export const rescheduleManagedBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, start: isoDateTime() }).parse(d))
  .handler(async ({ data }) => {
    const r = await bookingByToken(data.token);
    if (!r?.page) throw new Error("Booking not found.");
    await doReschedule(r, data.start, false);
    return { ok: true };
  });

async function ownerBooking(context: { supabase: any; userId: string }, id: string) {
  const { data: own } = await context.supabase.from("bookings").select("manage_token_hash").eq("id", id).eq("owner_id", context.userId).maybeSingle();
  if (!own) throw new Error("Booking not found.");
  const bs = await import("./booking.server");
  const db = await bs.admin();
  const { data: b } = await db.from("bookings").select("*").eq("id", id).eq("owner_id", context.userId).single();
  const { data: page } = await db.from("booking_pages").select("*").eq("id", b!.page_id).single();
  const { data: type } = b!.event_type_id ? await db.from("booking_event_types").select("*").eq("id", b!.event_type_id).maybeSingle() : { data: null };
  return { b: b as any, page: page as any, type: type as any, bs };
}

export const cancelBookingAsOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), message: z.string().trim().max(1000).default("") }).parse(d))
  .handler(async ({ data, context }) => {
    await doCancel(await ownerBooking(context, data.id), true, data.message);
    return { ok: true };
  });

export const rescheduleBookingAsOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), start: isoDateTime() }).parse(d))
  .handler(async ({ data, context }) => {
    await doReschedule(await ownerBooking(context, data.id), data.start, true);
    return { ok: true };
  });
