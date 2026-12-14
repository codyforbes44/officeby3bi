import { sanitizeEmailHtml } from "./email-html";
import { appUserReconnectRequired, callAsAppUser } from "@/integrations/lovable/appUserConnector";
import { getConnectionKeyForUser } from "./appUserConnections.server";

export const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
export const GMAIL = "google_mail";
export const GMAIL_READ_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/gmail.readonly",
];
/** Needed only to move messages to Gmail's Trash. Requested on connect; reads keep working on older read-only grants. */
export const GMAIL_MODIFY_SCOPE = "https://www.googleapis.com/auth/gmail.modify";
export const GMAIL_SCOPES = [...GMAIL_READ_SCOPES, GMAIL_MODIFY_SCOPE];

export class ReconnectNeeded extends Error {}
export class NotConnected extends Error {}

export async function gmailFetch(userId: string, path: string, init?: RequestInit, requiredScopes: string[] = GMAIL_READ_SCOPES): Promise<Response> {
  const connectionAPIKey = await getConnectionKeyForUser(userId, GMAIL);
  if (!connectionAPIKey) throw new NotConnected();
  const res = await callAsAppUser({
    gatewayBaseUrl: GATEWAY_BASE_URL,
    connectionAPIKey,
    connectorId: GMAIL,
    path,
    init,
    requiredScopes,
  });
  if (await appUserReconnectRequired(res)) throw new ReconnectNeeded();
  if (!res.ok) {
    const body = await res.text();
    console.error(`Gmail request failed [${res.status}]: ${body}`);
    throw new Error(`Gmail request failed [${res.status}]: ${body.slice(0, 300)}`);
  }
  return res;
}

type Header = { name: string; value: string };
export type GmailRow = { id: string; threadId: string; from: string; subject: string; date: string; snippet: string; unread: boolean };

const h = (hs: Header[] | undefined, n: string) => hs?.find((x) => x.name.toLowerCase() === n.toLowerCase())?.value ?? "";

export function toRow(m: any): GmailRow {
  const hs = m.payload?.headers as Header[] | undefined;
  return {
    id: m.id,
    threadId: m.threadId,
    from: h(hs, "From"),
    subject: h(hs, "Subject"),
    date: m.internalDate ? new Date(Number(m.internalDate)).toISOString() : h(hs, "Date"),
    snippet: decodeEntities(m.snippet ?? ""),
    unread: (m.labelIds ?? []).includes("UNREAD"),
  };
}

function decodeEntities(s: string) {
  return s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

/** Fetch metadata for many messages in one Gmail multipart batch request. */
export async function batchMetadata(userId: string, ids: string[]): Promise<GmailRow[]> {
  if (!ids.length) return [];
  const boundary = `batch_${crypto.randomUUID()}`;
  const parts = ids
    .map(
      (id, i) =>
        `--${boundary}\r\nContent-Type: application/http\r\nContent-ID: <item${i}>\r\n\r\nGET /gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date\r\n\r\n`,
    )
    .join("");
  const res = await gmailFetch(userId, "/batch/gmail/v1", {
    method: "POST",
    headers: { "Content-Type": `multipart/mixed; boundary=${boundary}` },
    body: `${parts}--${boundary}--`,
  });
  const ct = res.headers.get("content-type") ?? "";
  const m = /boundary=("?)([^";]+)\1/i.exec(ct);
  if (!ct.includes("multipart/mixed") || !m?.[2]) throw new Error("Unexpected Gmail batch response");
  const text = await res.text();
  const rows: GmailRow[] = [];
  const failures: string[] = [];
  for (const part of text.split(`--${m[2]}`)) {
    const status = /HTTP\/1\.1 (\d{3})/.exec(part);
    if (!status) continue;
    const bodyStart = part.indexOf("{");
    if (status[1] !== "200") {
      failures.push(status[1] ?? "");
      continue;
    }
    if (bodyStart >= 0) rows.push(toRow(JSON.parse(part.slice(bodyStart, part.lastIndexOf("}") + 1))));
  }
  if (failures.length) console.error(`Gmail batch: ${failures.length} parts failed (${failures.join(",")})`);
  const order = new Map(ids.map((id, i) => [id, i]));
  return rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

function b64url(data: string) {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

export function extractBody(payload: any): { html: string | null; text: string | null } {
  let html: string | null = null;
  let text: string | null = null;
  const walk = (p: any) => {
    if (!p) return;
    if (p.body?.data) {
      if (p.mimeType === "text/html" && !html) html = b64url(p.body.data);
      else if (p.mimeType === "text/plain" && !text) text = b64url(p.body.data);
    }
    (p.parts ?? []).forEach(walk);
  };
  walk(payload);
  // Sender-written HTML: active elements are removed here, before it ever reaches the reader frame.
  return { html: html === null ? null : sanitizeEmailHtml(html), text };
}

export function headerOf(m: any, n: string) {
  return h(m.payload?.headers, n);
}
