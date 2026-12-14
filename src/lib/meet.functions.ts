import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  admin, deleteRoom, listRooms, livekitEnv, mutePublishedTrack, newCode, removeParticipant,
  signLivekitToken, startRoomRecording, stopEgress,
} from "./meet.server";
import { finalizeMeeting } from "./meet.finalize.server";
import { joinSeatCore, joinStatusCore, newRoomSuffix, requestJoinCore, requestJoinInput, roomWaits, ticketInput } from "./meet-join.server";

const linkPart = z.string().min(1).max(80).regex(/^[A-Za-z0-9-]+$/);

/** Public Meets calls are counted per caller so links can't be guessed in bulk; refused if the count fails. */
async function limitPublic(service: "meetJoin" | "meetInfo") {
  const { guardPublic, PUBLIC_LIMITS, LimitError } = await import("./quota.server");
  try {
    await guardPublic(service === "meetJoin" ? "meet_join" : "meet_info", PUBLIC_LIMITS[service]);
  } catch (e) {
    throw new Error(e instanceof LimitError && e.kind === "limited" ? "Too many attempts. Please wait a few minutes and try again." : "Meets isn't available right now. Please try again.");
  }
}

export type JoinInfo = {
  identity: string;
  /** Secret proof of this seat; kept by the guest's browser and never shown to others. */
  ticket: string;
  name: string;
  status: "waiting" | "admitted" | "denied" | "left";
  role: "host" | "co_host" | "guest";
  title: string;
  code: string;
  waitingRoom: boolean;
  locked: boolean;
  hostJoined: boolean;
};

export type MeetingRow = {
  id: string; code: string; title: string; scheduled_at: string | null; scheduled_end: string | null;
  waiting_room: boolean; locked: boolean; calendar_event_id: string | null; created_at: string;
};

function makeCode() {
  return newCode();
}

/** Public: lobby info for a short link (abc-defg-hij) or personal room (r/<slug>). */
export const getMeetingInfo = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ code: linkPart.optional(), slug: linkPart.optional() }).strict().refine((v) => !!v.code !== !!v.slug).parse(input))
  .handler(async ({ data }) => {
    await limitPublic("meetInfo");
    const db = await admin();
    if (data.slug) {
      const { data: room } = await db.from("personal_rooms").select("slug,title,waiting_room,owner_id").eq("slug", data.slug).maybeSingle();
      if (!room) throw new Error("This personal room doesn't exist.");
      const { data: owner } = await db.from("profiles").select("display_name").eq("id", room.owner_id).maybeSingle();
      return { code: `r/${room.slug}`, title: room.title, waitingRoom: roomWaits(room), locked: false, hostName: owner?.display_name ?? "Host", personal: true };
    }
    const { data: meeting } = await db.from("meetings").select("code,title,waiting_room,locked,owner_id").eq("code", data.code!).maybeSingle();
    if (!meeting) throw new Error("This meeting link doesn't exist.");
    const { data: owner } = await db.from("profiles").select("display_name").eq("id", meeting.owner_id).maybeSingle();
    return { code: meeting.code, title: meeting.title, waitingRoom: meeting.waiting_room, locked: meeting.locked, hostName: owner?.display_name ?? "Host", personal: false };
  });

/** Public: a guest asks to join; creates a ticket (or resumes the caller's own) and returns current status. */
export const requestJoin = createServerFn({ method: "POST" })
  .inputValidator((input) => requestJoinInput.parse(input))
  .handler(async ({ data }): Promise<JoinInfo> => {
    await limitPublic("meetJoin");
    const db = await admin();
    const seat = await requestJoinCore(db, data);
    const { data: hosts } = await db.from("meeting_participants").select("user_id").eq("meeting_id", seat.meetingId).eq("role", "host").limit(1);
    const hostJoined = (hosts ?? []).some((h) => h.user_id);
    const rooms = await listRooms().catch(() => null);
    const liveHost = rooms?.rooms?.find((r) => r.name === data.code);
    return {
      identity: seat.identity, ticket: seat.ticket, name: seat.name,
      status: seat.status,
      role: "guest",
      title: seat.title, code: data.code,
      waitingRoom: seat.waitingRoom, locked: seat.locked,
      hostJoined: hostJoined || (liveHost ? liveHost.num_participants > 0 : false),
    };
  });

/** Public: guest polls its own ticket while in the waiting room. */
export const joinStatus = createServerFn({ method: "POST" })
  .inputValidator((input) => ticketInput.parse(input))
  .handler(async ({ data }) => joinStatusCore(await admin(), data));

/** Public: issues a LiveKit join token to the holder of an admitted ticket. */
export const getJoinToken = createServerFn({ method: "POST" })
  .inputValidator((input) => ticketInput.parse(input))
  .handler(async ({ data }) => {
    const p = await joinSeatCore(await admin(), data);
    const { url } = await livekitEnv();
    const token = await signLivekitToken({
      identity: p.identity,
      name: p.name,
      room: data.code,
      metadata: p.role,
      // Short-lived: a guest the host removes can't come back on an old pass; a new one needs a seat that is still admitted.
      ttlSec: 900,
      grant: {
        roomJoin: true, room: data.code,
        canPublish: true, canSubscribe: true, canPublishData: true,
        roomAdmin: p.role === "co_host",
      },
    });
    return { url, token, name: p.name };
  });

/** Authenticated: signed-in host (or account user) joins and bypasses the waiting room. */
export const joinAsHost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string; name?: string; slug?: boolean }) => input)
  .handler(async ({ data, context }): Promise<{ url: string; token: string; name: string; code: string }> => {
    const db = await admin();
    const code = data.code;
    let meetingId: string;
    if (data.slug) {
      const { data: room, error } = await db.from("personal_rooms").select("id,owner_id").eq("slug", code).maybeSingle();
      if (error || !room) throw new Error("This personal room doesn't exist.");
      if (room.owner_id !== context.userId) throw new Error("This personal room belongs to someone else.");
      meetingId = room.id;
    } else {
      const { data: meeting, error } = await db.from("meetings").select("id,owner_id").eq("code", code).maybeSingle();
      if (error || !meeting) throw new Error("This meeting link doesn't exist.");
      if (meeting.owner_id !== context.userId) throw new Error("Only the meeting owner joins as host.");
      meetingId = meeting.id;
    }
    const { data: profile } = await db.from("profiles").select("display_name").eq("id", context.userId).maybeSingle();
    const name = data.name?.trim().slice(0, 60) || profile?.display_name || "Host";
    const identity = context.userId;
    await db.from("meeting_participants").upsert(
      { meeting_id: meetingId, identity, name, role: "host", status: "admitted", user_id: context.userId },
      { onConflict: "meeting_id,identity" },
    );
    const { url } = await livekitEnv();
    const token = await signLivekitToken({
      identity, name, room: code, metadata: "host",
      grant: { roomJoin: true, room: code, canPublish: true, canSubscribe: true, canPublishData: true, roomAdmin: true },
    });
    return { url, token, name, code };
  });

/** Authenticated: create a meeting (instant or scheduled) with a short code. */
export const createMeeting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { title?: string; scheduled_at?: string | null; scheduled_end?: string | null; waiting_room?: boolean; calendar_event_id?: string | null }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const code = makeCode();
    const { data: meeting, error } = await db
      .from("meetings")
      .insert({
        owner_id: context.userId, code,
        title: data.title?.trim().slice(0, 120) || "Meeting",
        scheduled_at: data.scheduled_at ?? null,
        scheduled_end: data.scheduled_end ?? null,
        waiting_room: data.waiting_room ?? true,
        calendar_event_id: data.calendar_event_id ?? null,
      })
      .select("id,code,title,scheduled_at,scheduled_end,waiting_room,locked,calendar_event_id,created_at")
      .single();
    if (error) throw new Error("Could not create the meeting.");
    return meeting as MeetingRow;
  });

/** Authenticated: update meeting settings. */
export const updateMeeting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; waiting_room?: boolean; locked?: boolean; title?: string; scheduled_at?: string | null; scheduled_end?: string | null }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const patch: Record<string, unknown> = {};
    for (const k of ["waiting_room", "locked", "title", "scheduled_at", "scheduled_end"] as const) if (data[k] !== undefined) patch[k] = data[k];
    const { error } = await db.from("meetings").update(patch as never).eq("id", data.id).eq("owner_id", context.userId);
    if (error) throw new Error("Could not update the meeting.");
    return { ok: true };
  });

/** Authenticated: list this user's meetings. */
export const listMeetings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data: meetings } = await db
      .from("meetings").select("id,code,title,scheduled_at,scheduled_end,waiting_room,locked,calendar_event_id,created_at")
      .eq("owner_id", context.userId).order("created_at", { ascending: false }).limit(50);
    const { data: rooms } = await db.from("personal_rooms").select("id,slug,title,waiting_room,created_at").eq("owner_id", context.userId);
    const { data: recs } = await db
      .from("meeting_recordings").select("id,meeting_id,egress_id,status,started_at,ended_at")
      .eq("owner_id", context.userId).order("started_at", { ascending: false }).limit(50);
    const { data: notes } = await db
      .from("meeting_transcripts").select("id,meeting_id,summary,action_items,created_at")
      .eq("owner_id", context.userId).order("created_at", { ascending: false }).limit(50);
    return { meetings: meetings ?? [], rooms: rooms ?? [], recordings: recs ?? [], notes: notes ?? [] };
  });

/** Authenticated: ensure a personal room exists, return it. */
export const ensurePersonalRoom = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data: room } = await db.from("personal_rooms").select("id,slug,title,waiting_room,created_at").eq("owner_id", context.userId).maybeSingle();
    if (room) return room;
    const { data: profile } = await db.from("profiles").select("display_name").eq("id", context.userId).maybeSingle();
    const slug = `${(profile?.display_name ?? "room").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "room"}-${newRoomSuffix()}`;
    const { data: created, error } = await db
      .from("personal_rooms").insert({ owner_id: context.userId, slug }).select("id,slug,title,waiting_room,created_at").single();
    if (error) throw new Error("Could not create your personal room.");
    return created;
  });

/** Authenticated: live participants for the waiting room / people list. */
export const listParticipants = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) return [];
    const { data: participants } = await db
      .from("meeting_participants").select("id,identity,name,role,status,created_at")
      .eq("meeting_id", meeting.id).order("created_at", { ascending: true });
    return participants ?? [];
  });

/** Authenticated: admit or deny someone from the waiting room. */
export const decideParticipant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; admit: boolean }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: p } = await db.from("meeting_participants").select("id,meeting_id,meetings(owner_id)").eq("id", data.id).maybeSingle();
    if (!p || (p as any).meetings?.owner_id !== context.userId) throw new Error("Not allowed");
    const { error } = await db.from("meeting_participants").update({ status: data.admit ? "admitted" : "denied" }).eq("id", data.id);
    if (error) throw new Error("Could not update the participant.");
    return { ok: true };
  });

/** Authenticated: host controls that go straight to the LiveKit server. */
export const hostAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ code: linkPart, action: z.enum(["mute", "remove", "end"]), identity: z.string().min(1).max(100).optional() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can do that.");
    if (data.action === "mute" && data.identity) await mutePublishedTrack(data.code, data.identity);
    if (data.action === "remove" && data.identity) {
      // Close the seat first so the removed guest can't be issued another pass, then drop them from the live room.
      const { error } = await db.from("meeting_participants").update({ status: "denied" })
        .eq("meeting_id", meeting.id).eq("identity", data.identity).in("role", ["guest", "co_host"]);
      if (error) throw new Error("Could not remove the participant.");
      await removeParticipant(data.code, data.identity);
    }
    if (data.action === "end") {
      await deleteRoom(data.code);
      const { data: rec } = await db.from("meeting_recordings").select("id,egress_id").eq("meeting_id", meeting.id).eq("status", "active").maybeSingle();
      if (rec?.egress_id) await stopEgress(rec.egress_id).catch(() => {});
    }
    return { ok: true };
  });

/** Authenticated: mark a co-host (token takes effect on their next join). */
export const setCoHost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; coHost: boolean }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: p } = await db.from("meeting_participants").select("id,meetings(owner_id)").eq("id", data.id).maybeSingle();
    if (!p || (p as any).meetings?.owner_id !== context.userId) throw new Error("Not allowed");
    await db.from("meeting_participants").update({ role: data.coHost ? "co_host" : "guest" }).eq("id", data.id);
    return { ok: true };
  });

/** Authenticated: start a room recording (LiveKit composite egress). Limits live in meet-recording.server.ts. */
export const startRecording = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ code: linkPart }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can record.");
    const { assertCanRecord } = await import("./meet-recording.server");
    await assertCanRecord(db, context.userId, meeting.id);
    const egress = await startRoomRecording(data.code);
    const { error } = await db.from("meeting_recordings").insert({ meeting_id: meeting.id, owner_id: context.userId, egress_id: egress.egress_id, status: "active" });
    if (error) {
      // Never leave a recording running that nothing tracks.
      await stopEgress(egress.egress_id).catch(() => {});
      throw new Error("Couldn't start the recording. Please try again.");
    }
    return { ok: true };
  });

/** Authenticated: stop the active recording; the file arrives via the LiveKit webhook. */
export const stopRecording = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ code: linkPart }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can stop recording.");
    const { data: rec } = await db.from("meeting_recordings").select("id,egress_id").eq("meeting_id", meeting.id).eq("status", "active").maybeSingle();
    if (!rec?.egress_id) return { ok: true };
    await stopEgress(rec.egress_id);
    // Only an entry that is still active moves to stopped, so a file that already arrived is never re-opened.
    await db.from("meeting_recordings").update({ status: "stopped", ended_at: new Date().toISOString() }).eq("id", rec.id).eq("status", "active");
    return { ok: true };
  });

const captionSegment = z.object({ speaker: z.string().max(120), text: z.string().max(2000), at: z.union([z.string().max(40), z.number().finite()]).optional() });

/** Authenticated: append live caption segments to the meeting transcript (bounded per call and in total). */
export const appendCaptions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ code: linkPart, segments: z.array(captionSegment).max(200) }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Not allowed");
    const { data: t } = await db.from("meeting_transcripts").select("id,segments").eq("meeting_id", meeting.id).maybeSingle();
    if (t) {
      const merged = [...(t.segments as unknown[]), ...data.segments].slice(-500);
      await db.from("meeting_transcripts").update({ segments: merged as never }).eq("id", t.id);
    } else {
      await db.from("meeting_transcripts").insert({ meeting_id: meeting.id, owner_id: context.userId, segments: data.segments });
    }
    return { ok: true };
  });

/** Authenticated: finish the meeting — stop recording, end room, then summarize and email notes. */
export const endAndFinalize = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can end the meeting.");
    await deleteRoom(data.code).catch(() => {});
    const { data: rec } = await db.from("meeting_recordings").select("id,egress_id").eq("meeting_id", meeting.id).eq("status", "active").maybeSingle();
    if (rec?.egress_id) await stopEgress(rec.egress_id).catch(() => {});
    await finalizeMeeting(meeting.id);
    return { ok: true };
  });
