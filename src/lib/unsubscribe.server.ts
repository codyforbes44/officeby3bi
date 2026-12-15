/**
 * Decides how an unsubscribe request may be carried out. The unsubscribe header is written
 * by whoever sent the message, so nothing in it is trusted: web addresses must be plain
 * public https, and no email is ever sent on the user's behalf. A `mailto:` entry in the header
 * is ignored: it would let the sender pick a recipient, subject and body for mail from the user's
 * own mailbox. A page the user is offered to open must be on the sender's own site (the site of the
 * address the message came from), so the header can't point the user at an unrelated website.
 */
export type UnsubPlan = {
  oneClick: string | null;
  link: string | null;
};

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

/** True when the page is on the same site as the address the message came from. */
export function onSendersSite(url: URL, fromAddress: string | null | undefined): boolean {
  const from = String(fromAddress ?? "").trim().toLowerCase();
  const at = from.lastIndexOf("@");
  const domain = at > 0 ? from.slice(at + 1) : "";
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return false;
  return siteOf(url.hostname) === siteOf(domain);
}

export function planUnsubscribe(e: { list_unsubscribe: string | null; list_unsubscribe_post: boolean; from_address?: string | null }): UnsubPlan {
  const header = (e.list_unsubscribe ?? "").slice(0, 2000);
  const items = [...header.matchAll(/<([^<>]{1,1500})>/g)].map((m) => (m[1] ?? "").trim());
  const web = items.map((i) => (/^https:/i.test(i) ? publicHttpsUrl(i) : null)).find((u) => u) ?? null;
  // The one-click request is made by the server and shows the user nothing; a page the user opens
  // must belong to the sender they can see.
  return { oneClick: web && e.list_unsubscribe_post ? web.href : null, link: web && onSendersSite(web, e.from_address) ? web.href : null };
}
