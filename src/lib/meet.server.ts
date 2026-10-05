/**
 * Meets server helpers: LiveKit JWT signing (Web Crypto, Worker-safe) and the
 * LiveKit Server API (Twirp over HTTPS). Imported only from *.functions.ts
 * handler bodies and the public webhook route.
 */

export async function livekitEnv() {
  const url = process.env["LIVEKIT_URL"] ?? "";
  const key = process.env["LIVEKIT_API_KEY"] ?? "";
  const secret = process.env["LIVEKIT_API_SECRET"] ?? "";
  if (!url || !key || !secret) throw new Error("Meets isn't connected yet. Add your LiveKit keys first.");
  return { url, key, secret };
}

const b64url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export type VideoGrant = {
  roomJoin?: boolean;
  room?: string;
  roomAdmin?: boolean;
  roomCreate?: boolean;
  roomList?: boolean;
  roomRecord?: boolean;
  canPublish?: boolean;
  canSubscribe?: boolean;
  canPublishData?: boolean;
  hidden?: boolean;
};

/** Signs a LiveKit access token with HMAC SHA-256 via Web Crypto (no SDK needed on the Worker). */
export async function signLivekitToken(o: { identity: string; name?: string; room?: string; grant: VideoGrant; ttlSec?: number; metadata?: string }) {
  const { key, secret } = await livekitEnv();
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(
    JSON.stringify({
      iss: key,
      sub: o.identity,
      jti: o.identity,
      name: o.name,
      exp: now + (o.ttlSec ?? 6 * 3600),
      nbf: now - 10,
      metadata: o.metadata,
      video: o.grant,
    }),
  );
  const data = `${header}.${payload}`;
  const mac = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", mac, new TextEncoder().encode(data)));
  const b64 = btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${data}.${b64}`;
}

async function twirp<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const { url, key } = await livekitEnv();
  const adminToken = await signLivekitToken({
    identity: `server-${Date.now()}`,
    grant: { roomAdmin: true, room: "*", roomCreate: true, roomList: true, roomRecord: true },
    ttlSec: 120,
  });
  const base = url.replace(/^ws/i, "http").replace(/\/$/, "");
  const res = await fetch(`${base}/twirp/livekit.${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}`, "X-Api-Key": key },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`LiveKit ${path} failed (${res.status}): ${text.slice(0, 300)}`);
  return JSON.parse(text) as T;
}

export function listRooms() {
  return twirp<{ rooms: { name: string; num_participants: number; started_at?: string }[] }>("Room/ListRooms", {});
}

export async function deleteRoom(room: string) {
  return twirp("Room/DeleteRoom", { room });
}

export function removeParticipant(room: string, identity: string) {
  return twirp("Room/RemoveParticipant", { room, identity });
}

export function mutePublishedTrack(room: string, identity: string) {
  return twirp("Room/MutePublishedTrack", { room, identity, muted: true });
}

export function startRoomRecording(room: string) {
  return twirp<{ egress_id: string }>("Egress/StartRoomCompositeEgress", {
    room_name: room,
    layout: "speaker",
    audio_only: false,
    file_outputs: [{ filepath: `recordings/${room}-${Date.now()}.mp4` }],
  });
}

export function stopEgress(egressId: string) {
  return twirp<{ egress_id: string; status: string; file_results: { filename: string; size: string; download_url?: string; ended_at?: string }[] }>(
    "Egress/StopEgress",
    { egress_id: egressId },
  );
}

export async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const newCode = () =>
  [crypto.randomUUID().slice(0, 3), crypto.randomUUID().replace(/-/g, "").slice(0, 4), crypto.randomUUID().replace(/-/g, "").slice(0, 3)].join("-");
export const newIdentity = () => crypto.randomUUID();
