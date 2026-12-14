/**
 * Decides how an unsubscribe request may be carried out. The unsubscribe header is written
 * by whoever sent the message, so nothing in it is trusted: web addresses must be plain
 * public https, and an unsubscribe email may only go back to the sender's own domain.
 */
export type UnsubPlan = {
  oneClick: string | null;
  mailto: { to: string; subject: string; body: string } | null;
  link: string | null;
};

const clean = (s: string, max: number, keepNewlines = false) =>
  s.replace(keepNewlines ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

/** A plain public https address on the default port, with no embedded login. */
export function publicHttpsUrl(raw: string): URL | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
  const h = u.hostname.toLowerCase();
  if (!h.includes(".") || h.endsWith(".") || h.startsWith("[") || h.includes(":")) return null;
  if (/^[\d.]+$/.test(h) || /^0x/i.test(h)) return null; // no IP literals
  if (h === "localhost" || /\.(localhost|local|internal|lan|home|corp|test|invalid|onion)$/.test(h)) return null;
  return u;
}

/** The part of a host that identifies its owner (example.com, example.co.uk). */
export function siteOf(host: string): string {
  const parts = host.toLowerCase().split(".").filter(Boolean);
  const tld = parts[parts.length - 1] ?? "";
  const second = parts[parts.length - 2] ?? "";
  const n = tld.length === 2 && second.length <= 3 && parts.length >= 3 ? 3 : 2;
  return parts.slice(-n).join(".");
}

export function planUnsubscribe(e: { list_unsubscribe: string | null; list_unsubscribe_post: boolean; from_address: string }): UnsubPlan {
  const header = (e.list_unsubscribe ?? "").slice(0, 2000);
  const items = [...header.matchAll(/<([^<>]{1,1500})>/g)].map((m) => (m[1] ?? "").trim());
  const web = items.map((i) => (/^https:/i.test(i) ? publicHttpsUrl(i) : null)).find((u) => u) ?? null;
  const senderHost = e.from_address.trim().toLowerCase().split("@")[1] ?? "";

  let mailto: UnsubPlan["mailto"] = null;
  const raw = items.find((i) => /^mailto:/i.test(i));
  if (raw && senderHost) {
    try {
      const u = new URL(raw);
      const to = decodeURIComponent(u.pathname).trim().toLowerCase();
      const host = to.split("@")[1] ?? "";
      // Only ever write back to the sender's own domain, never to an address the sender picked elsewhere.
      if (/^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}$/.test(to) && siteOf(host) === siteOf(senderHost)) {
        mailto = {
          to,
          subject: clean(u.searchParams.get("subject") ?? "", 150) || "unsubscribe",
          body: clean(u.searchParams.get("body") ?? "", 500, true) || "Please unsubscribe me from this list.",
        };
      }
    } catch { /* not a usable mailto */ }
  }
  return { oneClick: web && e.list_unsubscribe_post ? web.href : null, mailto, link: web ? web.href : null };
}
