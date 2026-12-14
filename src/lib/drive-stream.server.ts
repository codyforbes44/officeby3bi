/**
 * Serves a Drive file from a signed ticket by streaming it from private storage. The browser
 * never receives a storage address: every request, including each range or resume request,
 * asks the database whether the person, share link or access key behind the ticket may still
 * open the file, and a long transfer is re-checked while it runs and cut off if access ended.
 */
import { readFileTicket, resolveFileTicket, type FileTicket } from "./drive-ticket.server";

/** How often an in-flight transfer asks again whether access still holds. */
export const STREAM_RECHECK_MS = 10_000;

const BASE: Record<string, string> = {
  "Cache-Control": "private, no-store, no-transform",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const gone = () => new Response("This file link is no longer available.", { status: 404, headers: BASE });

/** Types a browser may show in place; everything else is handed over as a download. */
const INLINE = /^(image\/(png|jpeg|gif|webp|avif|bmp)|video\/[\w.+-]+|audio\/[\w.+-]+|application\/pdf|text\/plain)$/;
// Files are user content served from the app's own address, so nothing in them may run here.
const LOCKED_CSP = "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'; sandbox";
const PDF_CSP = "frame-ancestors 'self'";

export function safeContentType(raw: string | null): string {
  const m = /^\s*([a-z0-9][\w.+-]{0,60}\/[\w.+-]{1,80})/i.exec(raw ?? "");
  const type = (m?.[1] ?? "application/octet-stream").toLowerCase();
  return type.startsWith("text/") ? `${type}; charset=utf-8` : type;
}

export function contentDisposition(kind: "inline" | "attachment", name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_").slice(0, 150) || "file";
  const utf8 = encodeURIComponent(name.slice(0, 200)).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

/** One plain byte range, or nothing: anything else is served as the whole file. */
export function safeRange(raw: string | null): string | null {
  const m = /^bytes=(\d{0,15})-(\d{0,15})$/.exec((raw ?? "").trim());
  return m && (m[1] || m[2]) ? `bytes=${m[1]}-${m[2]}` : null;
}

/** Passes bytes through, asking `still` every `everyMs`; the transfer is cut the moment it says no or can't answer. */
export function guardStream(body: ReadableStream<Uint8Array>, still: () => Promise<boolean>, everyMs = STREAM_RECHECK_MS, now: () => number = Date.now): ReadableStream<Uint8Array> {
  let last = now();
  return body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    async transform(chunk, controller) {
      if (now() - last >= everyMs) {
        last = now();
        let ok = false;
        try { ok = await still(); } catch { ok = false; }
        if (!ok) { controller.error(new Error("File access ended")); return; }
      }
      controller.enqueue(chunk);
    },
  }));
}

async function fromStorage(path: string, request: Request): Promise<Response | null> {
  const base = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!base || !key) return null;
  const headers = new Headers({ apikey: key, "Accept-Encoding": "identity" });
  if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);
  const range = safeRange(request.headers.get("range"));
  if (range) headers.set("Range", range);
  for (const h of ["if-range", "if-none-match", "if-modified-since"]) {
    const v = request.headers.get(h);
    if (v && v.length <= 200 && (h !== "if-range" || range)) headers.set(h, v);
  }
  const url = `${base.replace(/\/+$/, "")}/storage/v1/object/authenticated/drive/${path.split("/").map(encodeURIComponent).join("/")}`;
  try {
    return await fetch(url, { method: "GET", headers, redirect: "manual", signal: request.signal });
  } catch {
    return null;
  }
}

export async function serveDriveFile(request: Request): Promise<Response> {
  const raw = new URL(request.url).searchParams.get("t") ?? "";
  let ticket: FileTicket | null;
  try {
    ticket = await readFileTicket(raw);
  } catch {
    return new Response("File links aren't set up yet.", { status: 503, headers: BASE });
  }
  if (!ticket) return gone();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const file = await resolveFileTicket(supabaseAdmin, ticket);
  if (!file) return gone();

  const upstream = await fromStorage(file.path, request);
  if (!upstream || ![200, 206, 304, 416].includes(upstream.status)) {
    if (upstream) { console.error(`Drive storage answered ${upstream.status}`); void upstream.body?.cancel().catch(() => {}); }
    return gone();
  }

  const headers = new Headers(BASE);
  for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("Accept-Ranges", "bytes");
  if (upstream.status === 304 || upstream.status === 416) {
    void upstream.body?.cancel().catch(() => {});
    return new Response(null, { status: upstream.status, headers });
  }
  const type = safeContentType(upstream.headers.get("content-type"));
  const bare = type.split(";")[0] ?? "";
  const inline = ticket.d !== 1 && INLINE.test(bare);
  headers.set("Content-Type", type);
  headers.set("Content-Disposition", contentDisposition(inline ? "inline" : "attachment", file.name));
  headers.set("Content-Security-Policy", bare === "application/pdf" ? PDF_CSP : LOCKED_CSP);

  if (request.method === "HEAD") {
    // An empty stream rather than no body, so the file's real size stays in Content-Length.
    void upstream.body?.cancel().catch(() => {});
    return new Response(new ReadableStream<Uint8Array>({ start: (c) => c.close() }), { status: upstream.status, headers });
  }
  if (!upstream.body) return new Response(null, { status: upstream.status, headers });
  const t = ticket;
  const still = async () => (await resolveFileTicket(supabaseAdmin, t))?.path === file.path;
  let body = guardStream(upstream.body as ReadableStream<Uint8Array>, still);
  // On the published runtime a stream of known size keeps its Content-Length only through a
  // FixedLengthStream; elsewhere (local preview) the response is sent chunked.
  const Fixed = (globalThis as { FixedLengthStream?: new (n: number) => TransformStream<Uint8Array, Uint8Array> }).FixedLengthStream;
  const size = Number(upstream.headers.get("content-length"));
  if (Fixed && Number.isSafeInteger(size) && size > 0) body = body.pipeThrough(new Fixed(size));
  return new Response(body, { status: upstream.status, headers });
}
