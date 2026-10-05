import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  admin, deleteRoom, listRooms, livekitEnv, mutePublishedTrack, newCode, newIdentity, removeParticipant,
  signLivekitToken, startRoomRecording, stopEgress,
} from "./meet.server";
import { finalizeMeeting } from "./meet.finalize.server";

export type JoinInfo = {
  identity: string;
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
  .inputValidator((input: { code?: string; slug?: string }) => input)
  .handler(async ({ data }) => {
    const db = await admin();
    if (data.slug) {
      const { data: room } = await db.from("personal_rooms").select("slug,title,waiting_room,owner_id").eq("slug", data.slug).maybeSingle();
      if (!room) throw new Error("This personal room doesn't exist.");
      const { data: owner } = await db.from("profiles").select("display_name").eq("id", room.owner_id).maybeSingle();
      return { code: `r/${room.slug}`, title: room.title, waitingRoom: room.waiting_room, locked: false, hostName: owner?.display_name ?? "Host", personal: true };
    }
    const { data: meeting } = await db.from("meetings").select("code,title,waiting_room,locked,owner_id").eq("code", data.code!).maybeSingle();
    if (!meeting) throw new Error("This meeting link doesn't exist.");
    const { data: owner } = await db.from("profiles").select("display_name").eq("id", meeting.owner_id).maybeSingle();
    return { code: meeting.code, title: meeting.title, waitingRoom: meeting.waiting_room, locked: meeting.locked, hostName: owner?.display_name ?? "Host", personal: false };
  });

/** Public: a guest asks to join; creates/refreshes a ticket and returns current status. */
export const requestJoin = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; name: string; slug?: boolean }) => input)
  .handler(async ({ data }): Promise<JoinInfo> => {
    const db = await admin();
    const code = data.slug ? data.code : data.code;
    let meetingId: string, waitingRoom: boolean, locked: boolean, title: string;
    if (data.slug) {
      const { data: room, error } = await db.from("personal_rooms").select("id,title,waiting_room").eq("slug", code).maybeSingle();
      if (error || !room) throw new Error("This personal room doesn't exist.");
      meetingId = room.id; title = room.title; waitingRoom = room.waiting_room; locked = false;
    } else {
      const { data: meeting, error } = await db.from("meetings").select("id,title,waiting_room,locked").eq("code", code).maybeSingle();
      if (error || !meeting) throw new Error("This meeting link doesn't exist.");
      meetingId = meeting.id; title = meeting.title; waitingRoom = meeting.waiting_room; locked = meeting.locked;
    }
    const name = data.name.trim().slice(0, 60) || "Guest";
    // Same name rejoins as the same ticket so a refresh keeps its seat.
    const { data: existing } = await db
      .from("meeting_participants").select("id,identity,status").eq("meeting_id", meetingId).eq("name", name).limit(1).maybeSingle();
    let identity: string, status: string;
    if (existing && existing.status !== "denied") {
      identity = existing.identity; status = existing.status;
      await db.from("meeting_participants").update({ status: existing.status === "left" ? (waitingRoom ? "waiting" : "admitted") : existing.status }).eq("id", existing.id);
    } else {
      identity = newIdentity();
      status = waitingRoom ? "waiting" : "admitted";
      await db.from("meeting_participants").insert({ meeting_id: meetingId, identity, name, status });
    }
    const { data: hosts } = await db.from("meeting_participants").select("user_id").eq("meeting_id", meetingId).eq("role", "host").limit(1);
    const hostJoined = (hosts ?? []).some((h) => h.user_id);
    const rooms = await listRooms().catch(() => null);
    const liveHost = rooms?.rooms?.find((r) => r.name === code);
    return {
      identity, name,
      status: status as JoinInfo["status"],
      role: "guest",
      title, code,
      waitingRoom, locked,
      hostJoined: hostJoined || (liveHost ? liveHost.num_participants > 0 : false),
    };
  });

/** Public: guest polls its ticket while in the waiting room. */
export const joinStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; identity: string; slug?: boolean }) => input)
  .handler(async ({ data }) => {
    const db = await admin();
    let meetingId: string;
    if (data.slug) {
      const { data: room } = await db.from("personal_rooms").select("id").eq("slug", data.code).maybeSingle();
      if (!room) throw new Error("Room not found");
      meetingId = room.id;
    } else {
      const { data: meeting } = await db.from("meetings").select("id,locked").eq("code", data.code).maybeSingle();
      if (!meeting) throw new Error("Meeting not found");
      meetingId = meeting.id;
      if (meeting.locked) return { status: "waiting" as const, locked: true, message: "The host locked this meeting." };
    }
    const { data: p } = await db.from("meeting_participants").select("status,name")
      .eq("meeting_id", meetingId).eq("identity", data.identity).maybeSingle();
    if (!p) return { status: "waiting" as const, locked: false, message: "Rejoining…" };
    return {
      status: p.status as "waiting" | "admitted" | "denied" | "left",
      locked: false,
      message: p.status === "denied" ? "The host declined your request to join." : undefined,
    };
  });

/** Public: issues a LiveKit join token after the ticket is admitted (or for personal-room/guest-auto-admit). */
export const getJoinToken = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; identity: string; slug?: boolean }) => input)
  .handler(async ({ data }) => {
    const db = await admin();
    let meetingId: string;
    if (data.slug) {
      const { data: room } = await db.from("personal_rooms").select("id").eq("slug", data.code).maybeSingle();
      if (!room) throw new Error("Room not found");
      meetingId = room.id;
    } else {
      const { data: meeting } = await db.from("meetings").select("id,locked").eq("code", data.code).maybeSingle();
      if (!meeting) throw new Error("Meeting not found");
      meetingId = meeting.id;
    }
    const { data: p } = await db.from("meeting_participants").select("identity,name,status,role")
      .eq("meeting_id", meetingId).eq("identity", data.identity).maybeSingle();
    if (!p) throw new Error("Join request not found");
    if (p.status !== "admitted") throw new Error(p.status === "denied" ? "The host declined your request to join." : "You're still waiting for the host.");
    const { url } = await livekitEnv();
    const token = await signLivekitToken({
      identity: p.identity,
      name: p.name,
      room: data.code,
      metadata: p.role,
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
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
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
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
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
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .inputValidator((input: { id: string; waiting_room?: boolean; locked?: boolean; title?: string; scheduled_at?: string | null; scheduled_end?: string | null }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const patch: Record<string, unknown> = {};
    for (const k of ["waiting_room", "locked", "title", "scheduled_at", "scheduled_end"] as const) if (data[k] !== undefined) patch[k] = data[k];
    const { error } = await db.from("meetings").update(patch).eq("id", data.id).eq("owner_id", context.userId);
    if (error) throw new Error("Could not update the meeting.");
    return { ok: true };
  });

/** Authenticated: list this user's meetings. */
export const listMeetings = createServerFn({ method: "GET" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data: meetings } = await db
      .from("meetings").select("id,code,title,scheduled_at,scheduled_end,waiting_room,locked,calendar_event_id,created_at")
      .eq("owner_id", context.userId).order("created_at", { ascending: false }).limit(50);
    const { data: rooms } = await db.from("personal_rooms").select("id,slug,title,waiting_room,created_at").eq("owner_id", context.userId);
    const { data: recs } = await db
      .from("meeting_recordings").select("id,meeting_id,egress_id,status,drive_item_id,started_at,ended_at,drive_item_id")
      .eq("owner_id", context.userId).order("started_at", { ascending: false }).limit(50);
    const { data: notes } = await db
      .from("meeting_transcripts").select("id,meeting_id,summary,action_items,created_at")
      .eq("owner_id", context.userId).order("created_at", { ascending: false }).limit(50);
    return { meetings: meetings ?? [], rooms: rooms ?? [], recordings: recs ?? [], notes: notes ?? [] };
  });

/** Authenticated: ensure a personal room exists, return it. */
export const ensurePersonalRoom = createServerFn({ method: "GET" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data: room } = await db.from("personal_rooms").select("id,slug,title,waiting_room,created_at").eq("owner_id", context.userId).maybeSingle();
    if (room) return room;
    const { data: profile } = await db.from("profiles").select("display_name").eq("id", context.userId).maybeSingle();
    const slug = `${(profile?.display_name ?? "room").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "room"}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: created, error } = await db
      .from("personal_rooms").insert({ owner_id: context.userId, slug }).select("id,slug,title,waiting_room,created_at").single();
    if (error) throw new Error("Could not create your personal room.");
    return created;
  });

/** Authenticated: live participants for the waiting room / people list. */
export const listParticipants = createServerFn({ method: "POST" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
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
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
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
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .inputValidator((input: { code: string; action: "mute" | "remove" | "end"; identity?: string }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can do that.");
    if (data.action === "mute" && data.identity) await mutePublishedTrack(data.code, data.identity);
    if (data.action === "remove" && data.identity) await removeParticipant(data.code, data.identity);
    if (data.action === "end") {
      await deleteRoom(data.code);
      const { data: rec } = await db.from("meeting_recordings").select("id,egress_id").eq("meeting_id", meeting.id).eq("status", "active").maybeSingle();
      if (rec?.egress_id) await stopEgress(rec.egress_id).catch(() => {});
    }
    return { ok: true };
  });

/** Authenticated: mark a co-host (token takes effect on their next join). */
export const setCoHost = createServerFn({ method: "POST" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .inputValidator((input: { id: string; coHost: boolean }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: p } = await db.from("meeting_participants").select("id,meetings(owner_id)").eq("id", data.id).maybeSingle();
    if (!p || (p as any).meetings?.owner_id !== context.userId) throw new Error("Not allowed");
    await db.from("meeting_participants").update({ role: data.coHost ? "co_host" : "guest" }).eq("id", data.id);
    return { ok: true };
  });

/** Authenticated: start a room recording (LiveKit composite egress). */
export const startRecording = createServerFn({ method: "POST" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can record.");
    const egress = await startRoomRecording(data.code);
    await db.from("meeting_recordings").insert({ meeting_id: meeting.id, owner_id: context.userId, egress_id: egress.egress_id, status: "active" });
    return { ok: true };
  });

/** Authenticated: stop the active recording; the file arrives via the LiveKit webhook. */
export const stopRecording = createServerFn({ method: "POST" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Only the meeting owner can stop recording.");
    const { data: rec } = await db.from("meeting_recordings").select("id,egress_id").eq("meeting_id", meeting.id).eq("status", "active").maybeSingle();
    if (!rec?.egress_id) return { ok: true };
    await stopEgress(rec.egress_id);
    await db.from("meeting_recordings").update({ status: "stopped", ended_at: new Date().toISOString() }).eq("id", rec.id);
    return { ok: true };
  });

/** Authenticated: append live caption segments to the meeting transcript. */
export const appendCaptions = createServerFn({ method: "POST" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .inputValidator((input: { code: string; segments: { speaker: string; text: string; at: string }[] }) => input)
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: meeting } = await db.from("meetings").select("id").eq("code", data.code).eq("owner_id", context.userId).maybeSingle();
    if (!meeting) throw new Error("Not allowed");
    const { data: t } = await db.from("meeting_transcripts").select("id,segments").eq("meeting_id", meeting.id).maybeSingle();
    if (t) {
      const merged = [...(t.segments as unknown[]), ...data.segments].slice(-500);
      await db.from("meeting_transcripts").update({ segments: merged }).eq("id", t.id);
    } else {
      await db.from("meeting_transcripts").insert({ meeting_id: meeting.id, owner_id: context.userId, segments: data.segments });
    }
    return { ok: true };
  });

/** Authenticated: finish the meeting — stop recording, end room, then summarize and email notes. */
export const endAndFinalize = createServerFn({ method: "POST" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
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
