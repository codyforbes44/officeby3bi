/**
 * Limits for meeting recordings. The host decides how long a call is recorded, so every cost that
 * grows with it is capped here on the server: how often a recording can start, how long one may
 * run, how big the finished file may be, what kind of file it must be and how much recorded video
 * one account may keep. Recording entries are written only by the server (table rules allow
 * account holders to read their own, nothing else).
 */
import { stopEgress } from "./meet.server";

type Db = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

const GB = 1024 ** 3;
/**
 * The recorder writes one 720p/30 MP4 at about 3.1 Mbit/s (LiveKit's default room-composite
 * preset), roughly 1.4 GB per hour. Three hours is about 4.2 GB, so the file cap of 5 GB (also the
 * largest single file storage accepts) leaves headroom without letting a recording run unbounded.
 */
export const RECORDING_LIMITS = {
  maxSeconds: 3 * 3600,
  maxBytes: 5 * GB,
  maxStoredBytes: 50 * GB,
  startsPerMinute: 2,
  startsPerDay: 20,
} as const;

export type RecordingOutcome = "ignored" | "saved" | "rejected" | "failed";

/** An MP4 starts with a box whose type, at bytes 4-7, is "ftyp". */
export function looksLikeMp4(head: Uint8Array): boolean {
  return head.length >= 12 && head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70;
}

export function recordingName(raw: string | undefined, fallback: string): string {
  const base = (raw ?? "").split("/").pop() ?? "";
  const clean = base.replace(/[^\w .()-]/g, "_").replace(/\.mp4$/i, "").slice(0, 200).trim();
  return `${clean || fallback}.mp4`;
}

const sizeOf = (raw: unknown): number | null => {
  const n = typeof raw === "number" ? raw : typeof raw === "string" && /^\d{1,15}$/.test(raw) ? Number(raw) : NaN;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};

/** Bytes of recorded video this account still keeps in Drive. */
export async function storedRecordingBytes(db: Db, ownerId: string): Promise<number> {
  const { data: recs, error } = await db.from("meeting_recordings").select("drive_item_id").eq("owner_id", ownerId).eq("status", "copied").limit(1000);
  if (error) throw new Error("Recording storage check failed");
  const ids = (recs ?? []).map((r) => r.drive_item_id).filter((v): v is string => typeof v === "string");
  if (!ids.length) return 0;
  const { data: items, error: itemErr } = await db.from("drive_items").select("size").in("id", ids).eq("owner_id", ownerId);
  if (itemErr) throw new Error("Recording storage check failed");
  return (items ?? []).reduce((sum, i) => sum + (Number(i.size) || 0), 0);
}

/** Stops recordings that have run past the time limit. The finished file still arrives through the webhook. */
export async function stopOverlongRecordings(db: Db, o: { meetingId?: string; now?: number } = {}): Promise<number> {
  const cutoff = new Date((o.now ?? Date.now()) - RECORDING_LIMITS.maxSeconds * 1000).toISOString();
  let q = db.from("meeting_recordings").select("id,egress_id").eq("status", "active").lt("started_at", cutoff).limit(50);
  if (o.meetingId) q = q.eq("meeting_id", o.meetingId);
  const { data } = await q;
  let stopped = 0;
  for (const rec of data ?? []) {
    if (rec.egress_id) await stopEgress(rec.egress_id).catch(() => {});
    await db.from("meeting_recordings").update({ status: "stopped", ended_at: new Date().toISOString() }).eq("id", rec.id).eq("status", "active");
    stopped++;
  }
  return stopped;
}

/** Everything that must hold before a host's recording starts. Throws a message the host can read. */
export async function assertCanRecord(db: Db, userId: string, meetingId: string): Promise<void> {
  await stopOverlongRecordings(db, { meetingId });
  const { data: active } = await db.from("meeting_recordings").select("id").eq("meeting_id", meetingId).eq("status", "active").limit(1);
  if (active?.length) throw new Error("This meeting is already being recorded.");
  const { guardUser, LimitError } = await import("./quota.server");
  try {
    await guardUser(userId, "meet_recording", RECORDING_LIMITS.startsPerMinute, RECORDING_LIMITS.startsPerDay);
  } catch (e) {
    throw new Error(e instanceof LimitError && e.kind === "limited"
      ? "You've started a lot of recordings. Please try again later."
      : "Recording isn't available right now. Please try again.");
  }
  let used: number;
  try {
    used = await storedRecordingBytes(db, userId);
  } catch {
    throw new Error("Recording isn't available right now. Please try again.");
  }
  if (used >= RECORDING_LIMITS.maxStoredBytes) throw new Error("Your recordings have reached the storage limit. Delete older recordings from Drive to record again.");
}

type Transfer = { ok: true; bytes: number } | { ok: false; reason: "too_large" | "not_video" | "download" | "upload" };

/**
 * Copies a finished recording into private storage as a stream: nothing is held in memory, the
 * first bytes must be an MP4, and the copy is abandoned the moment it passes `maxBytes`.
 */
export async function transferRecording(o: { downloadUrl: string; declaredSize: number | null; path: string; maxBytes: number }): Promise<Transfer> {
  const base = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!base || !key) return { ok: false, reason: "upload" };
  let src: URL;
  try { src = new URL(o.downloadUrl); } catch { return { ok: false, reason: "download" }; }
  if (src.protocol !== "https:" || src.username || src.password) return { ok: false, reason: "download" };

  let res: Response;
  try { res = await fetch(src.href, { method: "GET", headers: { "Accept-Encoding": "identity" } }); } catch { return { ok: false, reason: "download" }; }
  if (!res.ok || !res.body) { void res.body?.cancel().catch(() => {}); return { ok: false, reason: "download" }; }
  const length = sizeOf(res.headers.get("content-length")) ?? o.declaredSize;
  if (length !== null && length > o.maxBytes) { void res.body.cancel().catch(() => {}); return { ok: false, reason: "too_large" }; }

  const reader = (res.body as ReadableStream<Uint8Array>).getReader();
  const first: Uint8Array[] = [];
  let have = 0;
  while (have < 12) {
    const { done, value } = await reader.read().catch(() => ({ done: true as const, value: undefined }));
    if (done || !value) break;
    first.push(value);
    have += value.byteLength;
  }
  const head = new Uint8Array(have);
  first.reduce((at, c) => { head.set(c, at); return at + c.byteLength; }, 0);
  if (!looksLikeMp4(head)) { void reader.cancel().catch(() => {}); return { ok: false, reason: "not_video" }; }

  let total = 0;
  let tooLarge = false;
  let pending: Uint8Array | null = head;
  let body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      let chunk: Uint8Array;
      if (pending) { chunk = pending; pending = null; }
      else {
        const { done, value } = await reader.read();
        if (done || !value) { controller.close(); return; }
        chunk = value;
      }
      total += chunk.byteLength;
      if (total > o.maxBytes) {
        tooLarge = true;
        void reader.cancel().catch(() => {});
        controller.error(new Error("Recording is over the size limit"));
        return;
      }
      controller.enqueue(chunk);
    },
    cancel() { void reader.cancel().catch(() => {}); },
  });
  // On the published runtime a streamed upload of known size needs a FixedLengthStream to carry its length.
  const Fixed = (globalThis as { FixedLengthStream?: new (n: number) => TransformStream<Uint8Array, Uint8Array> }).FixedLengthStream;
  if (Fixed && length !== null && length > 0) body = body.pipeThrough(new Fixed(length));

  const headers = new Headers({ apikey: key, "Content-Type": "video/mp4", "x-upsert": "false", "Cache-Control": "max-age=3600" });
  if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);
  const url = `${base.replace(/\/+$/, "")}/storage/v1/object/drive/${o.path.split("/").map(encodeURIComponent).join("/")}`;
  try {
    const up = await fetch(url, { method: "POST", headers, body, duplex: "half" } as RequestInit);
    void up.body?.cancel().catch(() => {});
    if (tooLarge) return { ok: false, reason: "too_large" };
    if (!up.ok) { console.error(`Recording upload answered ${up.status}`); return { ok: false, reason: "upload" }; }
  } catch {
    return { ok: false, reason: tooLarge ? "too_large" : "upload" };
  }
  if (tooLarge) return { ok: false, reason: "too_large" };
  return { ok: true, bytes: total };
}

export type EgressEnded = { egress_id?: string | undefined; file_results?: { filename?: string; download_url?: string; size?: string | number }[] | undefined };

/**
 * Handles a finished recording reported by the (already signature-checked) LiveKit webhook.
 * Each recording is claimed once, must belong to the meeting's own host, and is saved to that
 * host's Drive only if it is an MP4 within the size and storage limits; anything else is left out
 * and whatever was partly stored is removed.
 */
export async function saveFinishedRecording(db: Db, egress: EgressEnded, transfer: typeof transferRecording = transferRecording): Promise<RecordingOutcome> {
  if (!egress.egress_id || egress.egress_id.length > 200) return "ignored";
  const { data: rec } = await db.from("meeting_recordings").select("id,meeting_id,owner_id,egress_id").eq("egress_id", egress.egress_id).maybeSingle();
  if (!rec) return "ignored";
  // Claim it: a repeated or concurrent delivery of the same event finds nothing left to claim.
  const { data: claimed } = await db.from("meeting_recordings").update({ status: "processed", ended_at: new Date().toISOString() })
    .eq("id", rec.id).in("status", ["active", "stopped"]).select("id");
  if (!claimed?.length) return "ignored";
  const finish = async (status: "rejected" | "failed") => {
    await db.from("meeting_recordings").update({ status }).eq("id", rec.id);
    return status;
  };

  const { data: meeting } = await db.from("meetings").select("id,owner_id").eq("id", rec.meeting_id).maybeSingle();
  if (!meeting || meeting.owner_id !== rec.owner_id) return finish("rejected");
  const file = egress.file_results?.[0];
  if (!file?.download_url) return finish("failed");
  const declared = sizeOf(file.size);
  if (declared !== null && declared > RECORDING_LIMITS.maxBytes) return finish("rejected");
  let used: number;
  try { used = await storedRecordingBytes(db, rec.owner_id); } catch { return finish("failed"); }
  const room = RECORDING_LIMITS.maxStoredBytes - used;
  if (room <= 0 || (declared !== null && declared > room)) return finish("rejected");

  const itemId = crypto.randomUUID();
  const path = `${rec.owner_id}/${itemId}`;
  const discard = async () => { await db.storage.from("drive").remove([path]).then(() => {}, () => {}); };
  const moved = await transfer({ downloadUrl: file.download_url, declaredSize: declared, path, maxBytes: Math.min(RECORDING_LIMITS.maxBytes, room) });
  if (!moved.ok) {
    await discard();
    return finish(moved.reason === "too_large" || moved.reason === "not_video" ? "rejected" : "failed");
  }

  let parentId: string | null = null;
  const { data: folder } = await db.from("drive_items").select("id")
    .eq("owner_id", rec.owner_id).eq("name", "Meet Recordings").eq("kind", "folder").is("parent_id", null).is("trashed_at", null).limit(1).maybeSingle();
  if (folder) parentId = folder.id;
  else {
    const { data: created } = await db.from("drive_items").insert({
      name: "Meet Recordings", kind: "folder", owner_id: rec.owner_id, created_by: rec.owner_id, parent_id: null,
    }).select("id").single();
    parentId = created?.id ?? null;
  }
  const { error: rowErr } = await db.from("drive_items").insert({
    id: itemId, name: recordingName(file.filename, rec.egress_id ?? "recording"), kind: "file", owner_id: rec.owner_id, created_by: rec.owner_id,
    parent_id: parentId, size: moved.bytes, mime: "video/mp4", storage_path: path,
  });
  if (rowErr) {
    await discard();
    return finish("failed");
  }
  await db.from("meeting_recordings").update({ status: "copied", drive_item_id: itemId }).eq("id", rec.id);
  return "saved";
}
