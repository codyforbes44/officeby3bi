import { z } from "zod";
import { DRIVE_TOOLS } from "./drive.server";
import { obj, permanentProp, uuid, type KeyCtx, type Tool } from "./types";

/** Runs an existing Drive action under a second name, so both names share one implementation and one owner filter. */
const viaDrive = (name: string, db: any, c: KeyCtx, args: unknown) => {
  const tool = DRIVE_TOOLS.find((t) => t.name === name);
  if (!tool) throw new Error("Action unavailable");
  return tool.run(db, c, tool.schema.parse(args));
};

export const ACCOUNT_TOOLS: Tool[] = [
  {
    name: "whoami",
    description: "Show which key is calling, what it may do, and the account it belongs to.",
    scope: "any",
    schema: z.object({}),
    inputSchema: obj({}),
    run: async (db, c) => {
      const { data } = await db.from("profiles").select("email").eq("id", c.ownerId).maybeSingle();
      const full = c.scopes.includes("full");
      return { key: c.keyName ?? null, access: full ? "full" : "limited", permissions: full ? ["mail", "calendar", "drive"] : c.scopes, account: data?.email ?? null };
    },
  },
  {
    name: "read_file",
    description: "Get a download link for one Drive file. The link works for 5 minutes. Same as get_file_link.",
    scope: "full",
    schema: z.object({ id: uuid }),
    inputSchema: obj({ id: { type: "string", format: "uuid" } }, ["id"]),
    run: (db, c, a) => viaDrive("get_file_link", db, c, { id: a.id }),
  },
  {
    name: "delete_file",
    description: "Delete one Drive file or folder. By default it moves to Trash; pass permanent=true to delete it forever. Same as delete_files with one ID.",
    scope: "full",
    schema: z.object({ id: uuid, permanent: z.boolean().default(false) }),
    inputSchema: obj({ id: { type: "string", format: "uuid" }, permanent: permanentProp }, ["id"]),
    run: (db, c, a) => viaDrive("delete_files", db, c, { ids: [a.id], permanent: a.permanent }),
  },
  {
    name: "list_activity",
    description: "List what this account's access keys have done, newest first: key name, action, time and whether it worked.",
    scope: "full",
    schema: z.object({ limit: z.number().int().min(1).max(200).default(50) }),
    inputSchema: obj({ limit: { type: "integer", minimum: 1, maximum: 200, default: 50 } }),
    run: async (db, c, a) => {
      const { data, error } = await db.from("api_key_events").select("key_name,action,ok,status,created_at").eq("owner_id", c.ownerId).order("created_at", { ascending: false }).limit(a.limit);
      if (error) throw new Error(error.message);
      return { activity: (data ?? []).map((e: any) => ({ actor: `api key: ${e.key_name}`, action: e.action, ok: e.ok, status: e.status, at: e.created_at })) };
    },
  },
];
