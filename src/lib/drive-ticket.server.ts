/**
 * Drive file tickets. A file is never handed out as a storage URL: callers get a signed ticket
 * for /api/public/drive-file, which streams the file itself (drive-stream.server.ts). Every
 * request there asks the database whether the person, share link or access key behind the ticket
 * may still open the file, so removing a share, revoking a link or key, or trashing the file
 * takes effect on the next request and cuts off a transfer already running.
 */
import { z } from "zod";

export type FileTicket = { k: "user" | "link" | "key"; s: string; i: string; d?: 1 | undefined; e: number };
const shape = z.object({
  k: z.enum(["user", "link", "key"]), s: z.string().uuid(), i: z.string().uuid(), d: z.literal(1).optional(), e: z.number().int().positive(),
}).strict();

const enc = new TextEncoder();
const toB64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmacKey() {
  const secret = process.env["DRIVE_LINK_SECRET"];
  if (!secret || secret.length < 32) throw new Error("File links aren't set up yet.");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signFileTicket(t: Omit<FileTicket, "e">, ttlSec: number, now = Date.now()): Promise<string> {
  const body = toB64u(enc.encode(JSON.stringify({ ...t, e: Math.floor(now / 1000) + ttlSec })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(body)));
  return `${body}.${toB64u(sig)}`;
}

/** The ticket's contents when its signature is ours and it hasn't expired; otherwise null. */
export async function readFileTicket(raw: string, now = Date.now()): Promise<FileTicket | null> {
  const key = await hmacKey();
  if (typeof raw !== "string" || raw.length > 600 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(raw)) return null;
  const [body, sig] = raw.split(".") as [string, string];
  try {
    if (!(await crypto.subtle.verify("HMAC", key, fromB64u(sig), enc.encode(body)))) return null;
    const parsed = shape.safeParse(JSON.parse(new TextDecoder().decode(fromB64u(body))));
    if (!parsed.success || parsed.data.e * 1000 <= now) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export const fileTicketPath = (ticket: string) => `/api/public/drive-file?t=${encodeURIComponent(ticket)}`;

type TicketDb = { rpc: (fn: "drive_file_for_ticket", args: { _kind: string; _subject: string; _item: string; _download: boolean }) => PromiseLike<{ data: unknown; error: unknown }> };

/** Asks the database, right now, whether this ticket may still open its file. */
export async function resolveFileTicket(db: TicketDb, t: FileTicket): Promise<{ path: string; name: string } | null> {
  const { data, error } = await db.rpc("drive_file_for_ticket", { _kind: t.k, _subject: t.s, _item: t.i, _download: t.d === 1 });
  if (error) return null;
  const row = (Array.isArray(data) ? data[0] : null) as { storage_path?: unknown; name?: unknown } | null | undefined;
  if (!row || typeof row.storage_path !== "string" || !row.storage_path) return null;
  return { path: row.storage_path, name: typeof row.name === "string" && row.name ? row.name : "file" };
}

/** Origin for links handed to callers outside the browser (access-key tools). */
export async function requestOrigin(fallback: string): Promise<string> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = new URL(getRequest().url).origin;
    return /^https?:\/\//.test(origin) ? origin : fallback;
  } catch {
    return fallback;
  }
}
