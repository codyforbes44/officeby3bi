/**
 * Guest seats for Meets. Guests have no account, so a seat is proven by a secret
 * ticket handed to the browser that asked to join; only its SHA-256 is stored.
 * The participant identity is visible to everyone in the call and is never proof.
 */
import { z } from "zod";
import type { admin } from "./meet.server";

type Db = Awaited<ReturnType<typeof admin>>;

const code = z.string().min(1).max(80).regex(/^[A-Za-z0-9-]+$/);
const identity = z.string().uuid();
const ticket = z.string().regex(/^[a-f0-9]{64}$/);

export const requestJoinInput = z.object({
  code, name: z.string().max(200), slug: z.boolean().optional(),
  identity: identity.optional(), ticket: ticket.optional(),
}).strict();
export const ticketInput = z.object({ code, identity, ticket, slug: z.boolean().optional() }).strict();

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export const newTicket = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export async function ticketHash(t: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))));
}

type Status = "waiting" | "admitted" | "denied" | "left";

/** A personal-room link is only as private as its random part; new rooms get 128 bits. */
export const newRoomSuffix = () => hex(crypto.getRandomValues(new Uint8Array(16)));
export const strongRoomSlug = (slug: string) => /-[a-f0-9]{32}$/.test(slug);
/**
 * Guests may walk straight in only through a link nobody could guess. Older personal rooms have a
 * short, guessable ending, so their guests always wait for the host, whatever the room's setting says.
 */
export const roomWaits = (room: { slug: string; waiting_room: boolean }) => room.waiting_room || !strongRoomSlug(room.slug);

async function resolveMeeting(db: Db, c: string, slug: boolean | undefined) {
  if (slug) {
    const { data: room } = await db.from("personal_rooms").select("id,slug,title,waiting_room").eq("slug", c).maybeSingle();
    return room ? { meetingId: room.id, title: room.title, waitingRoom: roomWaits(room), locked: false } : null;
  }
  const { data: meeting } = await db.from("meetings").select("id,title,waiting_room,locked").eq("code", c).maybeSingle();
  return meeting ? { meetingId: meeting.id, title: meeting.title, waitingRoom: meeting.waiting_room, locked: meeting.locked } : null;
}

/** The caller's own seat, or null. A wrong ticket and a seat that doesn't exist look the same. */
async function ownSeat(db: Db, meetingId: string, id: string, proof: string) {
  const { data } = await db.from("meeting_participants").select("id,identity,name,status,role")
    .eq("meeting_id", meetingId).eq("identity", id).eq("ticket_hash", await ticketHash(proof)).maybeSingle();
  return data;
}

export async function requestJoinCore(db: Db, input: z.infer<typeof requestJoinInput>) {
  const m = await resolveMeeting(db, input.code, input.slug);
  if (!m) throw new Error(input.slug ? "This personal room doesn't exist." : "This meeting link doesn't exist.");
  const name = input.name.trim().slice(0, 60) || "Guest";
  // A seat is resumed only with its own ticket; a matching name is never enough.
  const existing = input.identity && input.ticket ? await ownSeat(db, m.meetingId, input.identity, input.ticket) : null;
  // Someone the host declined or removed stays out: their seat is never quietly replaced by a fresh one.
  if (existing && existing.status === "denied" && input.ticket) {
    return { ...m, identity: existing.identity, ticket: input.ticket, name: existing.name, status: "denied" as Status };
  }
  if (existing && input.ticket) {
    const status = (existing.status === "left" ? (m.waitingRoom ? "waiting" : "admitted") : existing.status) as Status;
    await db.from("meeting_participants").update({ status }).eq("id", existing.id);
    return { ...m, identity: existing.identity, ticket: input.ticket, name: existing.name, status: existing.status as Status };
  }
  const seat = { identity: crypto.randomUUID(), ticket: newTicket() };
  const status: Status = m.waitingRoom ? "waiting" : "admitted";
  await db.from("meeting_participants").insert({
    meeting_id: m.meetingId, identity: seat.identity, name, status, ticket_hash: await ticketHash(seat.ticket),
  });
  return { ...m, ...seat, name, status };
}

export async function joinStatusCore(db: Db, input: z.infer<typeof ticketInput>) {
  const m = await resolveMeeting(db, input.code, input.slug);
  if (!m) throw new Error(input.slug ? "Room not found" : "Meeting not found");
  if (m.locked) return { status: "waiting" as const, locked: true, message: "The host locked this meeting." };
  const p = await ownSeat(db, m.meetingId, input.identity, input.ticket);
  if (!p) return { status: "waiting" as const, locked: false, message: "Rejoining…" };
  return {
    status: p.status as Status,
    locked: false,
    message: p.status === "denied" ? "The host declined your request to join." : undefined,
  };
}

/** The admitted seat a room token may be signed for; throws for anything else. */
export async function joinSeatCore(db: Db, input: z.infer<typeof ticketInput>) {
  const m = await resolveMeeting(db, input.code, input.slug);
  if (!m) throw new Error(input.slug ? "Room not found" : "Meeting not found");
  const p = await ownSeat(db, m.meetingId, input.identity, input.ticket);
  if (!p) throw new Error("Join request not found");
  if (p.status !== "admitted") throw new Error(p.status === "denied" ? "The host declined your request to join." : "You're still waiting for the host.");
  return { identity: p.identity, name: p.name, role: p.role };
}

/**
 * True when the host closed this identity's seat in the room. A room pass stays valid at the video
 * service until it expires and can't be recalled, so the webhook asks this each time someone joins
 * and drops them again: a removed guest is out within moments, whatever pass they still hold.
 */
export async function seatClosed(db: Db, room: string, identity: string): Promise<boolean> {
  const [{ data: meeting }, { data: personal }] = await Promise.all([
    db.from("meetings").select("id").eq("code", room).maybeSingle(),
    db.from("personal_rooms").select("id").eq("slug", room).maybeSingle(),
  ]);
  const ids = [meeting?.id, personal?.id].filter((x): x is string => !!x);
  if (!ids.length) return false;
  const { data } = await db.from("meeting_participants").select("id").in("meeting_id", ids).eq("identity", identity).eq("status", "denied").limit(1);
  return !!data?.length;
}
