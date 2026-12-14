/**
 * Checks applied to incoming mail before anything is stored. Senders control every
 * name, type and byte, so files are classified by their content, stored under generated
 * names, and anything that could run is refused.
 */
export const INBOUND_LIMITS = { maxFiles: 20, maxFileBytes: 10 * 1024 * 1024, maxTotalBytes: 25 * 1024 * 1024, maxRecipients: 100 } as const;

/** Parses `Name <a@b.c>` or a bare address in linear time, on a bounded prefix. */
export function parseAddr(input: unknown): { name: string | null; address: string } {
  const s = String(input ?? "").slice(0, 1000);
  const gt = s.lastIndexOf(">");
  const lt = gt > 0 ? s.lastIndexOf("<", gt) : -1;
  if (lt >= 0 && gt > lt + 1) {
    return { name: s.slice(0, lt).replace(/"/g, "").trim().slice(0, 200) || null, address: s.slice(lt + 1, gt).trim().toLowerCase().slice(0, 320) };
  }
  return { name: null, address: s.trim().toLowerCase().slice(0, 320) };
}

// Programs, scripts, installers, shortcuts and disk images: never stored.
const REFUSED_EXT = new Set([
  "exe", "dll", "com", "scr", "pif", "cpl", "msi", "msp", "mst", "bat", "cmd", "ps1", "psm1", "psd1", "vbs", "vbe", "vb",
  "js", "jse", "mjs", "cjs", "ws", "wsf", "wsc", "wsh", "hta", "jar", "jnlp", "lnk", "url", "scf", "inf", "reg", "chm", "hlp",
  "apk", "ipa", "app", "dmg", "pkg", "deb", "rpm", "sh", "bash", "zsh", "csh", "ksh", "run", "elf", "so", "dylib", "sys", "drv",
  "iso", "img", "vhd", "vhdx", "msc", "gadget", "appx", "appxbundle", "msix", "application", "xll", "xlam", "ppam", "sct", "php", "py", "pl", "rb",
]);
// Files that can carry active content: kept, but only as an opaque download.
const ACTIVE_EXT = new Set(["html", "htm", "xhtml", "xht", "shtml", "mht", "mhtml", "svg", "svgz", "xml", "xsl", "xslt", "docm", "dotm", "xlsm", "xltm", "pptm", "potm", "ppsm"]);
const OLE_EXT = new Set(["doc", "dot", "xls", "xlt", "ppt", "pps", "msg", "vsd", "pub", "mpp"]);
const ZIP_TYPES: Record<string, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
};
const TEXT_TYPES: Record<string, string> = { txt: "text/plain", csv: "text/csv", ics: "text/calendar", md: "text/plain", log: "text/plain", vcf: "text/vcard" };
const OPAQUE = "application/octet-stream";

const starts = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** What the bytes really are, for the handful of types that matter here. */
function sniff(b: Uint8Array): string | null {
  if (starts(b, [0x4d, 0x5a])) return "exe";
  if (starts(b, [0x7f, 0x45, 0x4c, 0x46])) return "exe";
  if (starts(b, [0xfe, 0xed, 0xfa, 0xce]) || starts(b, [0xfe, 0xed, 0xfa, 0xcf]) || starts(b, [0xce, 0xfa, 0xed, 0xfe]) || starts(b, [0xcf, 0xfa, 0xed, 0xfe]) || starts(b, [0xca, 0xfe, 0xba, 0xbe])) return "exe";
  if (starts(b, [0x23, 0x21])) return "exe"; // #! script
  if (starts(b, [0xd0, 0xcf, 0x11, 0xe0])) return "ole";
  if (starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts(b, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts(b, [0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (starts(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  if (starts(b, [0x50, 0x4b, 0x03, 0x04])) return "zip";
  return null;
}

function looksActive(b: Uint8Array): boolean {
  const head = new TextDecoder("utf-8", { fatal: false }).decode(b.subarray(0, 2048)).toLowerCase();
  return /<\s*(?:!doctype\s+html|html|head|body|script|svg|iframe|object|embed)\b/.test(head) || /<\?xml/.test(head);
}
const looksText = (b: Uint8Array) => !b.subarray(0, 4096).includes(0);

/** A display name with no path, control or direction-override characters. */
export function safeFilename(input: unknown): string {
  const name = String(input ?? "")
    .replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/^[.\s]+/, "")
    .trim()
    .slice(0, 150);
  return name || "attachment";
}

export type Vetted =
  | { ok: true; filename: string; contentType: string }
  | { ok: false; reason: "empty" | "too_large" | "program" | "type_mismatch" };

/** Decides whether an incoming file may be stored, and under which type. Never trusts the sender's name or type. */
export function vetAttachment(a: { filename?: unknown; declaredType?: unknown; bytes: Uint8Array }): Vetted {
  if (a.bytes.byteLength === 0) return { ok: false, reason: "empty" };
  if (a.bytes.byteLength > INBOUND_LIMITS.maxFileBytes) return { ok: false, reason: "too_large" };
  const filename = safeFilename(a.filename);
  const ext = filename.includes(".") ? (filename.split(".").pop() ?? "").toLowerCase() : "";
  const declared = String(a.declaredType ?? "").toLowerCase().split(";")[0]!.trim();
  const kind = sniff(a.bytes);
  if (REFUSED_EXT.has(ext) || kind === "exe") return { ok: false, reason: "program" };
  if (/^application\/(?:x-msdownload|x-msdos-program|x-executable|x-sh|x-bat|javascript|x-javascript|java-archive|hta|x-ms-installer|vnd\.microsoft\.portable-executable)$/.test(declared) || declared === "text/javascript") {
    return { ok: false, reason: "program" };
  }
  // The old Office container is also what installers use: only accept it under a document name.
  if (kind === "ole") return OLE_EXT.has(ext) ? { ok: true, filename, contentType: OPAQUE } : { ok: false, reason: "type_mismatch" };
  if (ACTIVE_EXT.has(ext) || /(?:html|svg|xml)/.test(declared)) return { ok: true, filename, contentType: OPAQUE };
  if (kind && kind !== "zip") return { ok: true, filename, contentType: kind };
  if (kind === "zip") return { ok: true, filename, contentType: ZIP_TYPES[ext] ?? OPAQUE };
  // Unrecognised bytes: plain text only when it both claims to be and looks like it, and holds no markup.
  if (TEXT_TYPES[ext] && looksText(a.bytes) && !looksActive(a.bytes)) return { ok: true, filename, contentType: TEXT_TYPES[ext]! };
  return { ok: true, filename, contentType: OPAQUE };
}
