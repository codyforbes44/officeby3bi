import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type ListResult =
  | { state: "not_connected" | "reconnect" }
  | { state: "ok"; email: string; messages: import("./gmail.server").GmailRow[]; nextPageToken: string | null };

const gmailId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const gmailDestination = z.enum(["inbox", "archive", "spam", "trash"]);
const gmailOrganizationSuggestion = z.object({
  emailId: gmailId,
  folder: gmailDestination.nullable().default(null),
  category: z.string().trim().min(1).max(40).nullable().default(null),
  reason: z.string().trim().min(1).max(240),
});

export type GmailOrganizationSuggestion = z.infer<typeof gmailOrganizationSuggestion> & {
  subject: string;
  fromAddress: string;
  currentFolder: string;
};

function extractJsonArray(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const source = fenced ?? text.slice(text.indexOf("["), text.lastIndexOf("]") + 1);
  if (!source) throw new Error("Meta Muse returned an unreadable organization plan. Try again.");
  try {
    return JSON.parse(source);
  } catch {
    throw new Error("Meta Muse returned an unreadable organization plan. Try again.");
  }
}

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
  .inputValidator((d) => z.object({ id: gmailId }).parse(d))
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
  .inputValidator((d) => z.object({ ids: z.array(gmailId).min(1).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { gmailFetch, GMAIL_SCOPES } = await import("./gmail.server");
    return guard(async () => {
      for (const id of data.ids) {
        await gmailFetch(context.userId, `/gmail/v1/users/me/messages/${id}/trash`, { method: "POST" }, GMAIL_SCOPES);
      }
      return { state: "ok" as const, count: data.ids.length };
    });
  });

export const planGmailOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      label: z.enum(["INBOX", "SENT", "STARRED", "ALL"]),
      q: z.string().max(500).default(""),
      ids: z.array(gmailId).min(1).max(200),
      mode: z.enum(["cleanup", "categorize", "both"]),
      instructions: z.string().trim().max(1000).default(""),
      provider: z.enum(["muse", "lovable"]).default("muse"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { batchMetadata } = await import("./gmail.server");
    const { runAi } = await import("./ai.server");
    return guard(async () => {
      const rows = await batchMetadata(context.userId, data.ids);
      if (!rows.length) throw new Error("There are no Gmail messages to organize here.");
      const canMove = data.mode !== "categorize" && data.label !== "SENT";
      const canCategorize = data.mode !== "cleanup";
      const prompt = `You organize a Gmail mailbox. Return ONLY a JSON array. Each item must be {"emailId":"gmail message id","folder":"inbox|archive|spam|trash" or null,"category":"short reusable Gmail label" or null,"reason":"brief reason"}.

Rules:
- Include only messages where a useful change is warranted. Never invent IDs.
- Folder moves allowed: ${canMove ? "yes" : "no; folder must be null"}.
- Categories allowed: ${canCategorize ? "yes; use a small consistent set such as Work, Receipts, Newsletters, Personal, Travel" : "no; category must be null"}.
- Do not move legitimate mail to Trash unless the user's instruction clearly requests it.
- Use Spam only for clearly unwanted or deceptive mail.
${data.label === "INBOX" ? "- Do not suggest Inbox as a destination." : ""}
${data.instructions ? `- User instructions: ${data.instructions}` : ""}

Messages:
${JSON.stringify(rows.map((row) => ({ id: row.id, from: row.from, subject: row.subject, date: row.date, read: !row.unread, snippet: row.snippet.slice(0, 500) })))}`;
      const raw = await runAi(data.provider, prompt);
      const parsed = z.array(gmailOrganizationSuggestion).max(200).safeParse(extractJsonArray(raw));
      if (!parsed.success) throw new Error("Meta Muse returned an invalid organization plan. Try again.");
      const byId = new Map(rows.map((row) => [row.id, row] as const));
      const suggestions: GmailOrganizationSuggestion[] = [];
      for (const item of parsed.data) {
        const row = byId.get(item.emailId);
        if (!row) continue;
        const folder = canMove && !(data.label === "INBOX" && item.folder === "inbox") ? item.folder : null;
        const category = canCategorize ? item.category : null;
        if (!folder && !category) continue;
        suggestions.push({
          ...item,
          folder,
          category,
          subject: row.subject || "(no subject)",
          fromAddress: row.from,
          currentFolder: data.label.toLowerCase(),
        });
      }
      return { state: "ok" as const, suggestions };
    });
  });

export const applyGmailOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ suggestions: z.array(gmailOrganizationSuggestion).min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { gmailFetch, GMAIL_SCOPES } = await import("./gmail.server");
    return guard(async () => {
      const modify = async (ids: string[], addLabelIds: string[], removeLabelIds: string[]) => {
        if (!ids.length) return;
        await gmailFetch(context.userId, "/gmail/v1/users/me/messages/batchModify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids, addLabelIds, removeLabelIds }),
        }, GMAIL_SCOPES);
      };

      const groups = new Map<string, string[]>();
      for (const item of data.suggestions) {
        if (!item.folder) continue;
        groups.set(item.folder, [...(groups.get(item.folder) ?? []), item.emailId]);
      }
      await modify(groups.get("inbox") ?? [], ["INBOX"], ["SPAM", "TRASH"]);
      await modify(groups.get("archive") ?? [], [], ["INBOX"]);
      await modify(groups.get("spam") ?? [], ["SPAM"], ["INBOX"]);
      for (const id of groups.get("trash") ?? []) {
        await gmailFetch(context.userId, `/gmail/v1/users/me/messages/${id}/trash`, { method: "POST" }, GMAIL_SCOPES);
      }

      const categoryNames = [...new Set(data.suggestions.map((item) => item.category).filter((name): name is string => Boolean(name)))];
      let categorized = 0;
      if (categoryNames.length) {
        const labelsResult = await gmailFetch(context.userId, "/gmail/v1/users/me/labels", undefined, GMAIL_SCOPES).then((res) => res.json());
        const labels = new Map(((labelsResult.labels ?? []) as { id: string; name: string }[]).map((label) => [label.name.toLowerCase(), label.id]));
        for (const name of categoryNames) {
          let labelId = labels.get(name.toLowerCase());
          if (!labelId) {
            const created = await gmailFetch(context.userId, "/gmail/v1/users/me/labels", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name, labelListVisibility: "labelShow", messageListVisibility: "show" }),
            }, GMAIL_SCOPES).then((res) => res.json());
            labelId = created.id as string;
            labels.set(name.toLowerCase(), labelId);
          }
          const ids = data.suggestions.filter((item) => item.category === name).map((item) => item.emailId);
          await modify(ids, [labelId], []);
          categorized += ids.length;
        }
      }

      return {
        state: "ok" as const,
        moved: data.suggestions.filter((item) => item.folder).length,
        categorized,
      };
    });
  });
