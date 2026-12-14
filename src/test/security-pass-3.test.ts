/**
 * Third December 14 security pass: how a finished meeting recording is accepted into Drive.
 * Everything runs against an in-memory database and a stubbed network, so no recording, meeting,
 * file or email is created. The table rules behind it are exercised live, and rolled back, by
 * src/test/db/security-pass-3.sql.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { looksLikeMp4, recordingName, RECORDING_LIMITS, saveFinishedRecording, stopOverlongRecordings, transferRecording } from "@/lib/meet-recording.server";

const HOST = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

type Row = Record<string, any>;
let tables: Record<string, Row[]>;
let removed: string[];
function fakeDb() {
  const from = (table: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    let op: "select" | "insert" | "update" = "select";
    let patch: any = null;
    const run = () => {
      const rows = (tables[table] ??= []);
      if (op === "insert") {
        const item = { id: crypto.randomUUID(), ...patch };
        if (table === "drive_items" && tables["__failInsert"]?.length && item.kind === "file") return { data: null, error: { message: "refused" } };
        rows.push(item);
        return { data: [item], error: null };
      }
      const hit = rows.filter((r) => filters.every((f) => f(r)));
      if (op === "update") hit.forEach((r) => Object.assign(r, patch));
      return { data: hit, error: null };
    };
    const chain: any = {
      select: () => chain, limit: () => chain,
      eq: (k: string, v: unknown) => { filters.push((r) => r[k] === v); return chain; },
      in: (k: string, vs: unknown[]) => { filters.push((r) => vs.includes(r[k])); return chain; },
      is: (k: string, v: unknown) => { filters.push((r) => (v === null ? r[k] == null : r[k] === v)); return chain; },
      lt: (k: string, v: any) => { filters.push((r) => r[k] < v); return chain; },
      insert: (p: unknown) => { op = "insert"; patch = p; return chain; },
      update: (p: unknown) => { op = "update"; patch = p; return chain; },
      maybeSingle: async () => { const r = run(); return { data: r.data?.[0] ?? null, error: r.error }; },
      single: async () => { const r = run(); return { data: r.data?.[0] ?? null, error: r.error }; },
      then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad),
    };
    return chain;
  };
  return { from, storage: { from: () => ({ remove: async (paths: string[]) => { removed.push(...paths); return { data: [], error: null }; } }) } } as any;
}

const MP4_HEAD = Uint8Array.from([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 2, 0]);
const mp4 = (extra: number) => { const b = new Uint8Array(MP4_HEAD.length + extra); b.set(MP4_HEAD); return b; };
/** A download served in small pieces, the way a real transfer arrives. */
const pieces = (bytes: Uint8Array, size = 5) => new ReadableStream<Uint8Array>({
  start(c) { for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size)); c.close(); },
});

type Upload = { url: string; headers: Record<string, string>; bytes: number; failed: boolean };
let uploads: Upload[];
let download: () => Response;
let uploadStatus: number;
beforeEach(() => {
  tables = {
    meetings: [{ id: "m1", owner_id: HOST }],
    meeting_recordings: [{ id: "r1", meeting_id: "m1", owner_id: HOST, egress_id: "EG_1", status: "active" }],
    drive_items: [],
  };
  removed = [];
  uploads = [];
  uploadStatus = 200;
  download = () => new Response(pieces(mp4(84)));
  Object.assign(process.env, { SUPABASE_URL: "http://storage.test", SUPABASE_SERVICE_ROLE_KEY: "service-test", LIVEKIT_URL: "wss://livekit.test", LIVEKIT_API_KEY: "k", LIVEKIT_API_SECRET: "s" });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn(async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/twirp/")) return new Response("{}");
    if (!url.startsWith("http://storage.test/")) return download();
    const up: Upload = { url, headers: Object.fromEntries(new Headers(init?.headers).entries()), bytes: 0, failed: false };
    uploads.push(up);
    const reader = (init!.body as ReadableStream<Uint8Array>).getReader();
    try {
      for (;;) { const { done, value } = await reader.read(); if (done) break; up.bytes += value.byteLength; }
    } catch (e) { up.failed = true; throw e; }
    return new Response("{}", { status: uploadStatus });
  }));
});

const move = (o: Partial<Parameters<typeof transferRecording>[0]> = {}) =>
  transferRecording({ downloadUrl: "https://files.livekit.test/rec.mp4", declaredSize: null, path: `${HOST}/item-1`, maxBytes: 1000, ...o });

describe("Recording copy: streamed, typed by content and capped by size", () => {
  it("copies a real MP4 into private storage piece by piece and reports its true size", async () => {
    expect(await move()).toEqual({ ok: true, bytes: 100 });
    expect(uploads).toHaveLength(1);
    expect(uploads[0]!.url).toBe(`http://storage.test/storage/v1/object/drive/${HOST}/item-1`);
    expect(uploads[0]!.headers["content-type"]).toBe("video/mp4");
    expect(uploads[0]!.headers["x-upsert"]).toBe("false");
    expect(uploads[0]!.bytes).toBe(100);
  });

  it("refuses a file that announces itself as too large without storing a byte", async () => {
    download = () => new Response(pieces(mp4(84)), { headers: { "content-length": "5000" } });
    expect(await move()).toEqual({ ok: false, reason: "too_large" });
    download = () => new Response(pieces(mp4(84))); // no size from the file host: the size LiveKit reported is used
    expect(await move({ declaredSize: 5000 })).toEqual({ ok: false, reason: "too_large" });
    expect(uploads).toHaveLength(0);
  });

  it("cuts the copy off mid-stream when the file is bigger than it claimed", async () => {
    download = () => new Response(pieces(mp4(2000), 64), { headers: { "content-length": "100" } });
    expect(await move()).toEqual({ ok: false, reason: "too_large" });
    expect(uploads[0]!.failed).toBe(true);
    expect(uploads[0]!.bytes).toBeLessThanOrEqual(1000);
  });

  it("refuses anything that is not an MP4, whatever it is called or labelled", async () => {
    const page = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    download = () => new Response(pieces(page), { headers: { "content-type": "video/mp4" } });
    expect(await move({ downloadUrl: "https://files.livekit.test/evil.mp4" })).toEqual({ ok: false, reason: "not_video" });
    download = () => new Response(pieces(Uint8Array.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0xff, 0xff])));
    expect(await move()).toEqual({ ok: false, reason: "not_video" });
    download = () => new Response(pieces(new Uint8Array(0)));
    expect(await move()).toEqual({ ok: false, reason: "not_video" });
    expect(uploads).toHaveLength(0);
    expect(looksLikeMp4(MP4_HEAD)).toBe(true);
    expect(looksLikeMp4(MP4_HEAD.slice(0, 8))).toBe(false);
  });

  it("only fetches plain https addresses and treats download and storage failures as failures", async () => {
    for (const bad of ["http://files.livekit.test/a.mp4", "file:///etc/passwd", "https://user:pw@files.test/a.mp4", "not a url"]) {
      expect(await move({ downloadUrl: bad })).toEqual({ ok: false, reason: "download" });
    }
    download = () => new Response("gone", { status: 404 });
    expect(await move()).toEqual({ ok: false, reason: "download" });
    download = () => new Response(pieces(mp4(84)));
    uploadStatus = 413;
    expect(await move()).toEqual({ ok: false, reason: "upload" });
    delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
    expect(await move()).toEqual({ ok: false, reason: "upload" });
  });

  it("gives recordings safe names", () => {
    expect(recordingName("recordings/abc-defg-hij-1765700000000.mp4", "x")).toBe("abc-defg-hij-1765700000000.mp4");
    expect(recordingName("../../etc/<script>.exe", "x")).toBe("_script_.exe.mp4");
    expect(recordingName(undefined, "EG_1")).toBe("EG_1.mp4");
  });
});

describe("Finished recording: claimed once, for the meeting's own host, within the limits", () => {
  const ended = (o: Record<string, unknown> = {}) => ({ egress_id: "EG_1", file_results: [{ filename: "recordings/abc.mp4", download_url: "https://files.livekit.test/abc.mp4", size: "100", ...o }] });
  type Job = Parameters<typeof transferRecording>[0];
  const ok = vi.fn(async (_job: Job) => ({ ok: true as const, bytes: 100 }));
  beforeEach(() => ok.mockClear());

  it("saves a legitimate recording to the host's Drive with its measured size", async () => {
    expect(await saveFinishedRecording(fakeDb(), ended(), ok)).toBe("saved");
    const file = tables["drive_items"]!.find((i) => i["kind"] === "file")!;
    expect(file).toMatchObject({ owner_id: HOST, created_by: HOST, mime: "video/mp4", size: 100, name: "abc.mp4" });
    expect(file["storage_path"]).toBe(`${HOST}/${file["id"]}`);
    expect(tables["drive_items"]!.find((i) => i["kind"] === "folder")).toMatchObject({ name: "Meet Recordings", owner_id: HOST });
    expect(tables["meeting_recordings"]![0]).toMatchObject({ status: "copied", drive_item_id: file["id"] });
    expect(ok.mock.calls[0]![0]).toMatchObject({ maxBytes: RECORDING_LIMITS.maxBytes, path: file["storage_path"] });
  });

  it("ignores a repeated delivery and an unknown recording", async () => {
    const db = fakeDb();
    await saveFinishedRecording(db, ended(), ok);
    expect(await saveFinishedRecording(db, ended(), ok)).toBe("ignored");
    expect(await saveFinishedRecording(db, { ...ended(), egress_id: "EG_unknown" }, ok)).toBe("ignored");
    expect(await saveFinishedRecording(db, { file_results: [] }, ok)).toBe("ignored");
    expect(ok).toHaveBeenCalledTimes(1);
    expect(tables["drive_items"]!.filter((i) => i["kind"] === "file")).toHaveLength(1);
  });

  it("refuses a recording entry that doesn't belong to the meeting's own host", async () => {
    tables["meeting_recordings"]![0]!["owner_id"] = OTHER;
    expect(await saveFinishedRecording(fakeDb(), ended(), ok)).toBe("rejected");
    expect(ok).not.toHaveBeenCalled();
    expect(tables["drive_items"]).toHaveLength(0);
  });

  it("refuses an oversized recording before downloading it", async () => {
    expect(await saveFinishedRecording(fakeDb(), ended({ size: String(RECORDING_LIMITS.maxBytes + 1) }), ok)).toBe("rejected");
    expect(ok).not.toHaveBeenCalled();
    expect(tables["meeting_recordings"]![0]!["status"]).toBe("rejected");
  });

  it("refuses when the account's recorded video would pass its storage limit, and caps the copy to the room left", async () => {
    tables["meeting_recordings"]!.push({ id: "r0", meeting_id: "m0", owner_id: HOST, egress_id: "EG_0", status: "copied", drive_item_id: "d0" });
    tables["drive_items"]!.push({ id: "d0", owner_id: HOST, kind: "file", size: RECORDING_LIMITS.maxStoredBytes - 50 });
    expect(await saveFinishedRecording(fakeDb(), ended(), ok)).toBe("rejected");
    expect(ok).not.toHaveBeenCalled();
    // Size not declared: the copy itself is limited to what is left.
    tables["meeting_recordings"]![0]!["status"] = "stopped";
    const cut = vi.fn(async (_job: Job) => ({ ok: false as const, reason: "too_large" as const }));
    expect(await saveFinishedRecording(fakeDb(), ended({ size: undefined }), cut)).toBe("rejected");
    expect(cut.mock.calls[0]![0]).toMatchObject({ maxBytes: 50 });
  });

  it("leaves nothing behind when the copy is cut off, is not a video or can't be filed", async () => {
    for (const reason of ["too_large", "not_video", "upload"] as const) {
      tables["meeting_recordings"]![0]!["status"] = "active";
      const out = await saveFinishedRecording(fakeDb(), ended(), async () => ({ ok: false, reason }));
      expect(out).toBe(reason === "upload" ? "failed" : "rejected");
    }
    expect(removed).toHaveLength(3);
    expect(tables["drive_items"]).toHaveLength(0);
    tables["meeting_recordings"]![0]!["status"] = "active";
    tables["__failInsert"] = [{}];
    expect(await saveFinishedRecording(fakeDb(), ended(), ok)).toBe("failed");
    expect(removed).toHaveLength(4);
    expect(tables["drive_items"]!.filter((i) => i["kind"] === "file")).toHaveLength(0);
  });

  it("stops recordings that have passed the time limit and leaves shorter ones running", async () => {
    const now = Date.now();
    tables["meeting_recordings"] = [
      { id: "long", meeting_id: "m1", owner_id: HOST, egress_id: "EG_long", status: "active", started_at: new Date(now - (RECORDING_LIMITS.maxSeconds + 5) * 1000).toISOString() },
      { id: "short", meeting_id: "m1", owner_id: HOST, egress_id: "EG_short", status: "active", started_at: new Date(now - 600_000).toISOString() },
    ];
    expect(await stopOverlongRecordings(fakeDb(), { now })).toBe(1);
    expect(tables["meeting_recordings"]!.map((r) => r["status"])).toEqual(["stopped", "active"]);
    const stops = vi.mocked(fetch).mock.calls.filter((c) => String(c[0]).includes("StopEgress"));
    expect(stops).toHaveLength(1);
    expect(JSON.parse(String((stops[0]![1] as RequestInit).body))).toEqual({ egress_id: "EG_long" });
  });
});
