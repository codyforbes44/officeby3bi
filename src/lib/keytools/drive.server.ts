import { z } from "zod";
import { ids, idsProp, obj, permanentProp, uuid, type Tool } from "./types";

const COLS = "id,parent_id,kind,name,mime,size,starred,trashed_at,created_at,updated_at";
const name = z.string().trim().min(1).max(255);
const parent = uuid.nullable();
const parentProp = { type: ["string", "null"], format: "uuid", description: "Folder ID from list_files, or null for the top level" };
const MAX_FILE = 5 * 1024 * 1024 * 1024;

/** Only items the key's owner owns: files other people shared with them are out of reach. */
async function ownItem(db: any, ownerId: string, id: string, kind?: "file" | "folder") {
  const { data, error } = await db.from("drive_items").select("id,kind,name,storage_path").eq("owner_id", ownerId).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || (kind && data.kind !== kind)) throw new Error(kind === "folder" ? "Folder not found" : "File not found");
  return data as { id: string; kind: string; name: string; storage_path: string | null };
}

async function setTrashed(db: any, ownerId: string, list: string[], trashed: boolean) {
  const { data, error } = await db.from("drive_items").update({ trashed_at: trashed ? new Date().toISOString() : null }).eq("owner_id", ownerId).in("id", list).select("id");
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export const DRIVE_TOOLS: Tool[] = [
  {
    name: "list_files",
    description: "List Drive files and folders in a folder (top level by default), or search by name across Drive. Set trashed=true to list the Trash.",
    scope: "full",
    schema: z.object({ parent_id: parent.default(null), query: z.string().trim().min(1).max(200).optional(), trashed: z.boolean().default(false), limit: z.number().int().min(1).max(500).default(100) }),
    inputSchema: obj({ parent_id: parentProp, query: { type: "string", maxLength: 200 }, trashed: { type: "boolean", default: false }, limit: { type: "integer", minimum: 1, maximum: 500, default: 100 } }),
    run: async (db, c, a) => {
      let q = db.from("drive_items").select(COLS).eq("owner_id", c.ownerId).order("kind", { ascending: false }).order("name").limit(a.limit);
      q = a.trashed ? q.not("trashed_at", "is", null) : q.is("trashed_at", null);
      if (a.query) q = q.ilike("name", `%${a.query.replace(/[%_\\]/g, " ")}%`);
      else if (!a.trashed) q = a.parent_id ? q.eq("parent_id", a.parent_id) : q.is("parent_id", null);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return { items: data ?? [] };
    },
  },
  {
    name: "get_file_link",
    description: "Get a download link for one Drive file. The link works for 5 minutes.",
    scope: "full",
    schema: z.object({ id: uuid }),
    inputSchema: obj({ id: { type: "string", format: "uuid" } }, ["id"]),
    run: async (db, c, a) => {
      const item = await ownItem(db, c.ownerId, a.id, "file");
      if (!item.storage_path) throw new Error("File not found");
      // The link is a ticket tied to this key and re-checked on every use, so revoking the key ends it at once.
      const { signFileTicket, fileTicketPath, requestOrigin } = await import("../drive-ticket.server");
      const ticket = await signFileTicket(c.keyId ? { k: "key", s: c.keyId, i: item.id, d: 1 } : { k: "user", s: c.ownerId, i: item.id, d: 1 }, 300);
      return { name: item.name, url: `${await requestOrigin("https://3bi.io")}${fileTicketPath(ticket)}`, expires_in_seconds: 300 };
    },
  },
  {
    name: "create_drive_folder",
    description: "Create a Drive folder.",
    scope: "full",
    schema: z.object({ name, parent_id: parent.default(null) }),
    inputSchema: obj({ name: { type: "string", minLength: 1, maxLength: 255 }, parent_id: parentProp }, ["name"]),
    run: async (db, c, a) => {
      if (a.parent_id) await ownItem(db, c.ownerId, a.parent_id, "folder");
      const { data, error } = await db.from("drive_items").insert({ owner_id: c.ownerId, created_by: c.ownerId, parent_id: a.parent_id, kind: "folder", name: a.name }).select(COLS).single();
      if (error) throw new Error(error.message);
      return { folder: data };
    },
  },
  {
    name: "upload_file",
    description: "Add a file to Drive. Returns a one-time upload link: send the file bytes to it with an HTTP PUT within 2 hours. If the upload fails, delete the file entry.",
    scope: "full",
    schema: z.object({ name, parent_id: parent.default(null), mime: z.string().max(200).default("application/octet-stream"), size: z.number().int().min(0).max(MAX_FILE) }),
    inputSchema: obj({ name: { type: "string", minLength: 1, maxLength: 255 }, parent_id: parentProp, mime: { type: "string", default: "application/octet-stream" }, size: { type: "integer", minimum: 0, maximum: MAX_FILE, description: "File size in bytes" } }, ["name", "size"]),
    run: async (db, c, a) => {
      if (a.parent_id) await ownItem(db, c.ownerId, a.parent_id, "folder");
      const id = crypto.randomUUID();
      const path = `${c.ownerId}/${id}`;
      // Row first: storage rules look the row up.
      const { data: row, error } = await db.from("drive_items").insert({ id, owner_id: c.ownerId, created_by: c.ownerId, parent_id: a.parent_id, kind: "file", name: a.name, mime: a.mime, size: a.size, storage_path: path }).select(COLS).single();
      if (error) throw new Error(error.message);
      const { data: up, error: upErr } = await db.storage.from("drive").createSignedUploadUrl(path);
      if (upErr || !up) {
        await db.from("drive_items").delete().eq("owner_id", c.ownerId).eq("id", id);
        throw new Error(upErr?.message ?? "Couldn't start the upload");
      }
      return { file: row, upload: { method: "PUT", url: up.signedUrl, headers: { "Content-Type": a.mime }, expires_in_seconds: 7200 } };
    },
  },
  {
    name: "update_file",
    description: "Rename, move or star a Drive file or folder. Only the fields you pass are changed.",
    scope: "full",
    schema: z.object({ id: uuid, name: name.optional(), parent_id: parent.optional(), starred: z.boolean().optional() }),
    inputSchema: obj({ id: { type: "string", format: "uuid" }, name: { type: "string", minLength: 1, maxLength: 255 }, parent_id: parentProp, starred: { type: "boolean" } }, ["id"]),
    run: async (db, c, a) => {
      await ownItem(db, c.ownerId, a.id);
      const patch: Record<string, unknown> = {};
      if (a.name !== undefined) patch["name"] = a.name;
      if (a.starred !== undefined) patch["starred"] = a.starred;
      if (a.parent_id !== undefined) {
        if (a.parent_id) await ownItem(db, c.ownerId, a.parent_id, "folder");
        patch["parent_id"] = a.parent_id;
      }
      if (!Object.keys(patch).length) throw new Error("Nothing to change");
      const { data, error } = await db.from("drive_items").update(patch).eq("owner_id", c.ownerId).eq("id", a.id).select(COLS).single();
      if (error) throw new Error(error.message);
      return { item: data };
    },
  },
  {
    name: "restore_files",
    description: "Move Drive files or folders out of Trash.",
    scope: "full",
    schema: z.object({ ids }),
    inputSchema: obj({ ids: idsProp }, ["ids"]),
    run: async (db, c, a) => ({ restored: await setTrashed(db, c.ownerId, a.ids, false) }),
  },
  {
    name: "delete_files",
    description: "Delete Drive files or folders. By default they move to Trash; pass permanent=true to delete them forever, including everything inside a folder.",
    scope: "full",
    schema: z.object({ ids: ids.max(20), permanent: z.boolean().default(false) }),
    inputSchema: obj({ ids: { ...idsProp, maxItems: 20 }, permanent: permanentProp }, ["ids"]),
    run: async (db, c, a) => {
      if (!a.permanent) return { trashed: await setTrashed(db, c.ownerId, a.ids, true), deleted: 0 };
      let deleted = 0;
      for (const id of a.ids as string[]) {
        const { data: own } = await db.from("drive_items").select("id").eq("owner_id", c.ownerId).eq("id", id).maybeSingle();
        if (!own) continue;
        const { data: rows, error } = await db.rpc("drive_subtree", { _root: id });
        if (error) throw new Error(error.message);
        // Stored bytes go first, then the rows.
        const paths = (rows ?? []).map((r: any) => r.storage_path).filter((p: unknown): p is string => typeof p === "string" && p.startsWith(`${c.ownerId}/`));
        for (let i = 0; i < paths.length; i += 100) {
          const rm = await db.storage.from("drive").remove(paths.slice(i, i + 100));
          if (rm.error) throw new Error(rm.error.message);
        }
        const del = await db.from("drive_items").delete().eq("owner_id", c.ownerId).eq("id", id);
        if (del.error) throw new Error(del.error.message);
        deleted++;
      }
      return { trashed: 0, deleted };
    },
  },
];
