import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type ListResult =
  | { state: "not_connected" | "reconnect" }
  | { state: "ok"; email: string; messages: import("./gmail.server").GmailRow[]; nextPageToken: string | null };

async function guard<T>(fn: () => Promise<T>): Promise<T | { state: "not_connected" | "reconnect" }> {
  const { NotConnected, ReconnectNeeded } = await import("./gmail.server");
  try {
    return await fn();
  } catch (e) {
    if (e instanceof NotConnected) return { state: "not_connected" };
    if (e instanceof ReconnectNeeded) return { state: "reconnect" };
    throw e;
  }
}

export const startGmailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const clientAPIKey = process.env["GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"];
    if (!clientAPIKey) throw new Error("Gmail connection isn't configured yet.");
    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser } = await import("./appUserConnections.server");
    const { GATEWAY_BASE_URL, GMAIL, GMAIL_SCOPES } = await import("./gmail.server");
    const request = getRequest();
    if (!request) throw new Error("Connect must start from an app request.");
    const url = new URL(request.url);
    const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL("/oauth/gmail/return", sandboxHost ? `https://${sandboxHost}` : url.origin).toString();
    const existing = await getConnectionKeyForUser(context.userId, GMAIL);
    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: GMAIL,
      appUserId: context.userId,
      clientAPIKey,
      returnUrl,
      connectionAPIKey: existing ?? undefined,
      credentialsConfiguration: { scopes: GMAIL_SCOPES },
    });
    return { authorizationUrl };
  });

export const completeGmailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { saveConnectionKeyForUser } = await import("./appUserConnections.server");
    const { GATEWAY_BASE_URL, GMAIL } = await import("./gmail.server");
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(GATEWAY_BASE_URL, data.code);
    if (connectorId !== GMAIL) throw new Error("Connection returned the wrong service.");
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    return { ok: true };
  });

export const disconnectGmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser, deleteConnectionKeyForUser } = await import("./appUserConnections.server");
    const { GATEWAY_BASE_URL, GMAIL } = await import("./gmail.server");
    const key = await getConnectionKeyForUser(context.userId, GMAIL);
    if (key) await disconnectAppUser({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey: key, connectorId: GMAIL });
    await deleteConnectionKeyForUser(context.userId, GMAIL);
    return { ok: true };
  });

export const listGmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ q: z.string().max(500).default(""), label: z.enum(["INBOX", "SENT", "STARRED", "ALL"]).default("INBOX"), pageToken: z.string().max(200).optional() }).parse(d),
  )
  .handler(async ({ data, context }): Promise<ListResult> => {
    const { gmailFetch, batchMetadata } = await import("./gmail.server");
    return guard(async () => {
      const qs = new URLSearchParams({ maxResults: "25" });
      if (data.label !== "ALL") qs.set("labelIds", data.label);
      if (data.q) qs.set("q", data.q);
      if (data.pageToken) qs.set("pageToken", data.pageToken);
      const [list, profile] = await Promise.all([
        gmailFetch(context.userId, `/gmail/v1/users/me/messages?${qs}`).then((r) => r.json()),
        gmailFetch(context.userId, "/gmail/v1/users/me/profile").then((r) => r.json()),
      ]);
      const ids = ((list.messages ?? []) as { id: string }[]).map((m) => m.id);
      const messages = await batchMetadata(context.userId, ids);
      return { state: "ok" as const, email: profile.emailAddress as string, messages, nextPageToken: (list.nextPageToken as string) ?? null };
    });
  });

export const getGmailMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { gmailFetch, extractBody, headerOf } = await import("./gmail.server");
    return guard(async () => {
      const m = await gmailFetch(context.userId, `/gmail/v1/users/me/messages/${data.id}?format=full`).then((r) => r.json());
      const { html, text } = extractBody(m.payload);
      return {
        state: "ok" as const,
        id: m.id as string,
        from: headerOf(m, "From"),
        to: headerOf(m, "To"),
        cc: headerOf(m, "Cc"),
        subject: headerOf(m, "Subject"),
        messageId: headerOf(m, "Message-ID"),
        date: new Date(Number(m.internalDate)).toISOString(),
        html,
        text,
      };
    });
  });

/** Moves messages to Gmail's Trash (recoverable for 30 days in Gmail). */
export const trashGmailMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)).min(1).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { gmailFetch, GMAIL_SCOPES } = await import("./gmail.server");
    return guard(async () => {
      for (const id of data.ids) {
        await gmailFetch(context.userId, `/gmail/v1/users/me/messages/${id}/trash`, { method: "POST" }, GMAIL_SCOPES);
      }
      return { state: "ok" as const, count: data.ids.length };
    });
  });
