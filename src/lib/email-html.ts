/**
 * Hardening for email HTML shown in a reader frame. The frame is sandboxed without scripts;
 * this removes active elements as a second layer and the policy blocks everything except
 * inline styles and images, so a message can't load code, post a form or embed another page.
 */
export const EMAIL_FRAME_CSP =
  "default-src 'none'; img-src https: data: cid:; media-src https: data:; style-src 'unsafe-inline'; font-src https: data:; form-action 'none'; frame-src 'none'; object-src 'none'";

const BLOCKS = ["script", "iframe", "object", "embed", "applet", "noscript", "template"];

/** Removes <tag>…</tag> blocks in one pass; an unclosed block is cut to the end. */
function stripBlock(html: string, tag: string): string {
  const open = new RegExp(`<${tag}\\b`, "gi");
  const close = `</${tag}`;
  let out = "";
  let at = 0;
  const lower = html.toLowerCase();
  for (let m = open.exec(html); m; m = open.exec(html)) {
    if (m.index < at) continue;
    out += html.slice(at, m.index);
    const end = lower.indexOf(close, m.index);
    if (end < 0) return out;
    const gt = html.indexOf(">", end);
    if (gt < 0) return out;
    at = gt + 1;
    open.lastIndex = at;
  }
  return out + html.slice(at);
}

export function sanitizeEmailHtml(input: string): string {
  let html = String(input ?? "").slice(0, 2_000_000);
  for (const tag of BLOCKS) html = stripBlock(html, tag);
  return html
    .replace(/<\/?(?:form|input|button|textarea|select|option|meta|base|link|frame|frameset)\b[^>]*>/gi, "")
    .replace(/\son[a-z]{1,30}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\b(href|src|action|formaction|xlink:href|background)(\s*=\s*["']?)\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"'>\s]*/gi, "$1$2#");
}
