import { createHash } from "crypto";
import { z } from "zod";
import { isoDateTime } from "./iso-datetime";
import { sendAsOwner } from "./send.server";
import { folderName, folderPatch, folderPath, mailFolderDestination, systemFolderIds } from "./mail-folders";

import { allows, type KeyCtx, type Scope, type Tool } from "./keytools/types";
import { MAIL_FULL_TOOLS } from "./keytools/mail.server";
import { CALENDAR_TOOLS } from "./keytools/calendar.server";
import { DRIVE_TOOLS } from "./keytools/drive.server";
import { ACCOUNT_TOOLS } from "./keytools/account.server";

export type { KeyCtx, Scope, Tool };

export async function authenticate(db: any, header: string | null): Promise<KeyCtx | null> {
  const m = /^Bearer\s+(3bi_[A-Za-z0-9_-]{20,})$/.exec(header ?? "");
  if (!m) return null;
  if (!m[1]) return null;
  const hash = createHash("sha256").update(m[1]).digest("hex");
  const { data } = await db.from("api_keys").select("id,name,owner_id,scopes,revoked_at").eq("key_hash", hash).maybeSingle();
  if (!data || data.revoked_at) return null;
  await db.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { ownerId: data.owner_id, scopes: data.scopes as Scope[], keyId: data.id, keyName: data.name ?? "key" };
}

const ids = z.array(z.string().uuid()).min(1).max(100);


const strip = (html: string) =>
  html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "").replace(/<br\s*\/?>|<\/p>|<\/div>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\n{3,}/g, "\n\n").trim();

const idsSchema = { type: "object", properties: { ids: { type: "array", items: { type: "string", format: "uuid" }, minItems: 1, maxItems: 100 } }, required: ["ids"], additionalProperties: false };

const MAIL_TOOLS: Tool[] = [
  {
    name: "list_folders", description: "List built-in and nested Mail folders with IDs, parents and full paths.", scope: "read",
    schema: z.object({}), inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async (db, c) => {
      const { data, error } = await db.from("mail_folders").select("id,name,parent_id,parent_system").eq("owner_id", c.ownerId).order("name");
      if (error) throw new Error(error.message);
      return { folders: [...systemFolderIds.map((id) => ({ id, name: id, parent_id: null, path: id, system: true })), ...(data ?? []).map((f: any) => ({ ...f, path: folderPath(f.id, data ?? []), system: false }))] };
    },
  },
  {
    name: "create_folder", description: "Create a Mail folder at the root, under Inbox, or under an existing custom folder. Returns its stable ID.", scope: "organize",
    schema: z.object({ name: folderName, parent: z.union([z.literal("inbox"), z.string().uuid()]).nullable().default(null) }),
    inputSchema: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: 80 }, parent: { type: ["string", "null"], description: "inbox, a custom folder ID from list_folders, or null for a root folder" } }, required: ["name"], additionalProperties: false },
    run: async (db, c, a) => {
      const { data, error } = await db.from("mail_folders").insert({ owner_id: c.ownerId, name: a.name, parent_id: a.parent && a.parent !== "inbox" ? a.parent : null, parent_system: a.parent === "inbox" ? "inbox" : null }).select("id,name,parent_id,parent_system").single();
      if (error) throw new Error(error.message);
      return { folder: data };
    },
  },
  {
    name: "list_addresses",
    description: "List the user's email addresses (mailboxes) and aliases they can send from, with domain verification status.",
    scope: "read",
    schema: z.object({}).passthrough(),
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async (db, c) => {
      const { data: mbs } = await db.from("mailboxes").select("id,address,display_name,domains(name,status)").eq("owner_id", c.ownerId);
      const { data: als } = await db.from("mailbox_aliases").select("id,address,mailbox_id").eq("owner_id", c.ownerId);
      return {
        addresses: (mbs ?? []).map((m: any) => ({ id: m.id, address: m.address, display_name: m.display_name, domain_status: m.domains?.status, can_send: ["verified", "partially_verified"].includes(m.domains?.status) })),
        aliases: als ?? [],
      };
    },
  },
  {
    name: "list_emails",
    description: "List emails in a folder, newest first. Optionally filter by address, unread state, or a search term (matches subject, sender, and snippet).",
    scope: "read",
    schema: z.object({
      folder: mailFolderDestination.default("inbox"),
      mailbox_id: z.string().uuid().optional(),
      query: z.string().max(200).optional(),
      unread_only: z.boolean().default(false),
      limit: z.number().int().min(1).max(100).default(25),
      before: isoDateTime().optional(),
    }),
    inputSchema: {
      type: "object",
      properties: {
        folder: { type: "string", description: "Built-in folder name or custom folder UUID from list_folders", default: "inbox" },
        mailbox_id: { type: "string", format: "uuid", description: "Only emails for this address (see list_addresses)" },
        query: { type: "string", maxLength: 200 },
        unread_only: { type: "boolean", default: false },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 25 },
        before: { type: "string", format: "date-time", description: "Pagination: return emails created before this time" },
      },
      additionalProperties: false,
    },
    run: async (db, c, a) => {
      let q = db
        .from("emails")
        .select("id,folder,custom_folder_id,mailbox_id,from_address,from_name,to_addresses,subject,snippet,read,starred,created_at")
        .eq("owner_id", c.ownerId)
        .order("created_at", { ascending: false })
        .limit(a.limit);
      q = systemFolderIds.some((id) => id === a.folder) ? q.eq("folder", a.folder).is("custom_folder_id", null) : q.eq("custom_folder_id", a.folder);
      if (a.mailbox_id) q = q.eq("mailbox_id", a.mailbox_id);
      if (a.unread_only) q = q.eq("read", false);
      if (a.before) q = q.lt("created_at", a.before);
      if (a.query) {
        const s = a.query.replace(/[%,()]/g, " ");
        q = q.or(`subject.ilike.%${s}%,from_address.ilike.%${s}%,snippet.ilike.%${s}%`);
      }
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return { emails: data ?? [] };
    },
  },
  {
    name: "get_email",
    description: "Open one email: headers, plain-text body, and attachment list.",
    scope: "read",
    schema: z.object({ id: z.string().uuid() }),
    inputSchema: { type: "object", properties: { id: { type: "string", format: "uuid" } }, required: ["id"], additionalProperties: false },
    run: async (db, c, a) => {
      const { data: e } = await db
        .from("emails")
        .select("id,folder,custom_folder_id,mailbox_id,from_address,from_name,to_addresses,cc_addresses,subject,text_body,html,read,starred,created_at,message_id,spam_reason")
        .eq("owner_id", c.ownerId)
        .eq("id", a.id)
        .maybeSingle();
      if (!e) throw new Error("Email not found");
      const { data: atts } = await db.from("email_attachments").select("filename,content_type,size").eq("owner_id", c.ownerId).eq("email_id", e.id);
      const { html, text_body, ...rest } = e;
      return { ...rest, body: (text_body || (html ? strip(html) : "")).slice(0, 100000), attachments: atts ?? [] };
    },
  },
  {
    name: "send_email",
    description: "Send an email from one of the user's addresses (or one of its aliases). To reply, pass reply_to_email_id; the reply threads with the original.",
    scope: "send",
    schema: z.object({
      from_mailbox_id: z.string().uuid(),
      alias_id: z.string().uuid().optional(),
      to: z.array(z.string().email()).min(1).max(50),
      cc: z.array(z.string().email()).max(50).default([]),
      subject: z.string().max(998),
      text: z.string().min(1).max(200000),
      reply_to_email_id: z.string().uuid().optional(),
    }),
    inputSchema: {
      type: "object",
      properties: {
        from_mailbox_id: { type: "string", format: "uuid", description: "Address id from list_addresses" },
        alias_id: { type: "string", format: "uuid", description: "Optional alias of that address to send from" },
        to: { type: "array", items: { type: "string", format: "email" }, minItems: 1, maxItems: 50 },
        cc: { type: "array", items: { type: "string", format: "email" }, maxItems: 50 },
        subject: { type: "string", maxLength: 998 },
        text: { type: "string", description: "Plain-text body" },
        reply_to_email_id: { type: "string", format: "uuid" },
      },
      required: ["from_mailbox_id", "to", "subject", "text"],
      additionalProperties: false,
    },
    run: async (db, c, a) => {
      let inReplyTo: string | undefined;
      if (a.reply_to_email_id) {
        const { data: orig } = await db.from("emails").select("message_id").eq("owner_id", c.ownerId).eq("id", a.reply_to_email_id).maybeSingle();
        if (!orig) throw new Error("Original email not found");
        inReplyTo = orig.message_id ?? undefined;
      }
      return sendAsOwner(db, c.ownerId, {
        mailboxId: a.from_mailbox_id,
        aliasId: a.alias_id,
        to: a.to,
        cc: a.cc,
        subject: a.subject,
        text: a.text,
        inReplyTo,
        attachments: [],
      });
    },
  },
  {
    name: "move_emails",
    description: "Move received emails to Inbox, Archive, Trash, or a custom Mail folder ID from list_folders. Sent and Drafts are not moved.",
    scope: "organize",
    schema: z.object({ ids, folder: z.union([z.enum(["inbox", "archive", "trash"]), z.string().uuid()]) }),
    inputSchema: { ...idsSchema, properties: { ...idsSchema.properties, folder: { type: "string", description: "inbox, archive, trash, or a custom folder UUID" } }, required: ["ids", "folder"] },
    run: async (db, c, a) => {
      const patch = folderPatch(a.folder);
      if (patch.custom_folder_id) {
        const { data: target, error } = await db.from("mail_folders").select("id").eq("id", patch.custom_folder_id).eq("owner_id", c.ownerId).maybeSingle();
        if (error || !target) throw new Error("Destination folder not found");
      }
      const { data, error } = await db.from("emails").update(patch).eq("owner_id", c.ownerId).in("id", a.ids).neq("folder", "drafts").neq("folder", "sent").select("id");
      if (error) throw new Error(error.message);
      return { moved: data?.length ?? 0 };
    },
  },
  {
    name: "mark_read",
    description: "Mark emails as read or unread.",
    scope: "organize",
    schema: z.object({ ids, read: z.boolean().default(true) }),
    inputSchema: { ...idsSchema, properties: { ...idsSchema.properties, read: { type: "boolean", default: true } } },
    run: async (db, c, a) => {
      const { data, error } = await db.from("emails").update({ read: a.read }).eq("owner_id", c.ownerId).in("id", a.ids).select("id");
      if (error) throw new Error(error.message);
      return { updated: data?.length ?? 0 };
    },
  },
  {
    name: "report_spam",
    description: "Move emails to Spam. By default also blocks their senders so future mail goes to Spam.",
    scope: "organize",
    schema: z.object({ ids, block_sender: z.boolean().default(true) }),
    inputSchema: { ...idsSchema, properties: { ...idsSchema.properties, block_sender: { type: "boolean", default: true } } },
    run: async (db, c, a) => {
      const { data: rows } = await db.from("emails").update({ folder: "spam", spam_reason: "reported" }).eq("owner_id", c.ownerId).in("id", a.ids).select("from_address");
      const patterns = [...new Set((rows ?? []).map((r: any) => String(r.from_address).toLowerCase()).filter(Boolean))] as string[];
      if (a.block_sender && patterns.length) {
        await db.from("sender_rules").delete().eq("owner_id", c.ownerId).in("pattern", patterns).eq("kind", "allow");
        await db.from("sender_rules").upsert(patterns.map((p) => ({ owner_id: c.ownerId, pattern: p, kind: "block" })), { onConflict: "owner_id,pattern" });
      }
      return { moved: rows?.length ?? 0, blocked: a.block_sender ? patterns : [] };
    },
  },
  {
    name: "not_spam",
    description: "Move emails from Spam back to the Inbox and trust their senders.",
    scope: "organize",
    schema: z.object({ ids }),
    inputSchema: idsSchema,
    run: async (db, c, a) => {
      const { data: rows } = await db.from("emails").update({ folder: "inbox", spam_reason: null }).eq("owner_id", c.ownerId).in("id", a.ids).select("from_address");
      const patterns = [...new Set((rows ?? []).map((r: any) => String(r.from_address).toLowerCase()).filter(Boolean))] as string[];
      if (patterns.length) {
        await db.from("sender_rules").delete().eq("owner_id", c.ownerId).in("pattern", patterns).eq("kind", "block");
        await db.from("sender_rules").upsert(patterns.map((p) => ({ owner_id: c.ownerId, pattern: p, kind: "allow" })), { onConflict: "owner_id,pattern" });
      }
      return { moved: rows?.length ?? 0 };
    },
  },
];

/** Every action a key can reach. Mail read/send/organize for limited keys; the rest needs a full access key. */
export const TOOLS: Tool[] = [...ACCOUNT_TOOLS, ...MAIL_TOOLS, ...MAIL_FULL_TOOLS, ...CALENDAR_TOOLS, ...DRIVE_TOOLS];

export const visibleTools = (c: KeyCtx) => TOOLS.filter((t) => allows(c.scopes, t.scope));

export type ToolOutcome =
  | { ok: true; result: unknown }
  | { ok: false; reason: "unknown" | "forbidden" | "invalid" | "failed"; message: string }
  | { ok: false; reason: "limited"; message: string; retryAfter: number };

/** Each key may run this many actions in any 60 seconds, across the assistant endpoint and the web API. */
export const CALLS_PER_MINUTE = 120;

/** Seconds until the key may call again, or null when it is under the limit. Counted from the activity record, since the server keeps no memory between requests. */
async function waitSeconds(db: any, c: KeyCtx): Promise<number | null> {
  if (!c.keyId) return null;
  const { data } = await db.from("api_key_events").select("created_at").eq("owner_id", c.ownerId).eq("key_id", c.keyId).order("created_at", { ascending: false }).range(CALLS_PER_MINUTE - 1, CALLS_PER_MINUTE - 1);
  const at = data?.[0]?.created_at;
  if (!at) return null;
  const left = 60_000 - (Date.now() - new Date(at).getTime());
  return left > 0 ? Math.ceil(left / 1000) : null;
}

async function decide(db: any, c: KeyCtx, name: unknown, args: unknown): Promise<ToolOutcome> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return { ok: false, reason: "unknown", message: `Unknown tool: ${String(name)}` };
  if (!allows(c.scopes, tool.scope)) {
    return { ok: false, reason: "forbidden", message: tool.scope === "full" ? "This action needs a full access key." : `This key doesn't have the "${tool.scope}" permission.` };
  }
  const parsed = tool.schema.safeParse(args ?? {});
  if (!parsed.success) return { ok: false, reason: "invalid", message: `Invalid arguments: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}` };
  try {
    return { ok: true, result: await tool.run(db, c, parsed.data) };
  } catch (e) {
    return { ok: false, reason: "failed", message: e instanceof Error ? e.message : "Tool failed" };
  }
}

/**
 * The one place a key's permission is checked before an action runs; the assistant endpoint and the web API both go through it.
 * It also enforces the per-key call limit and records the call (key name, action, outcome; never the arguments or results).
 */
export async function runTool(db: any, c: KeyCtx, name: unknown, args: unknown): Promise<ToolOutcome> {
  const wait = await waitSeconds(db, c);
  if (wait !== null) return { ok: false, reason: "limited", retryAfter: wait, message: `This key is limited to ${CALLS_PER_MINUTE} calls a minute. Try again in ${wait} seconds.` };
  const out = await decide(db, c, name, args);
  if (c.keyId) {
    try {
      await db.from("api_key_events").insert({ owner_id: c.ownerId, key_id: c.keyId, key_name: c.keyName ?? "key", action: String(name).slice(0, 80), ok: out.ok, status: out.ok ? "ok" : out.reason });
    } catch {
      // A missed record must not fail the action itself.
    }
  }
  return out;
}

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: any };

export async function handleRpc(db: any, c: KeyCtx, msg: Rpc) {
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id: msg.id ?? null, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
  switch (msg.method) {
    case "initialize":
      return ok({
        protocolVersion: typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : "2025-06-18",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "3bi-mail", title: "3ʙɪ Mail", version: "1.0.0" },
        instructions: "Work with the user's own 3ʙɪ account. The tools listed depend on the key's permissions. Call list_addresses first to get address ids for sending.",
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: visibleTools(c).map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })) });
    case "tools/call": {
      const out = await runTool(db, c, msg.params?.name, msg.params?.arguments);
      if (out.ok) return ok({ content: [{ type: "text", text: JSON.stringify(out.result, null, 2) }], structuredContent: out.result });
      if (out.reason === "unknown") return err(-32602, out.message);
      return ok({ isError: true, content: [{ type: "text", text: out.message }] });
    }
    default:
      return err(-32601, `Method not found: ${msg.method}`);
  }
}
