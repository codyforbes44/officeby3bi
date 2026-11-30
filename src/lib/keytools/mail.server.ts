import { z } from "zod";
import { folderName } from "../mail-folders";
import { ids, idsProp, obj, permanentProp, uuid, type Tool } from "./types";

/** Removes attachment files, then the messages. Only rows owned by the key's owner are touched. */
async function purge(db: any, ownerId: string, emailIds: string[]) {
  const { data: own, error } = await db.from("emails").select("id").eq("owner_id", ownerId).in("id", emailIds);
  if (error) throw new Error(error.message);
  const owned = (own ?? []).map((r: any) => String(r.id));
  if (!owned.length) return 0;
  const { data: files } = await db.from("email_attachments").select("storage_path").eq("owner_id", ownerId).in("email_id", owned);
  const paths = (files ?? []).map((f: any) => String(f.storage_path)).filter((p: string) => p.startsWith(`${ownerId}/`));
  if (paths.length) await db.storage.from("attachments").remove(paths);
  await db.from("email_attachments").delete().eq("owner_id", ownerId).in("email_id", owned);
  const del = await db.from("emails").delete().eq("owner_id", ownerId).in("id", owned);
  if (del.error) throw new Error(del.error.message);
  return owned.length;
}

export const MAIL_FULL_TOOLS: Tool[] = [
  {
    name: "delete_emails",
    description: "Delete emails. By default they move to Trash; pass permanent=true to delete them forever with their attachments.",
    scope: "full",
    schema: z.object({ ids, permanent: z.boolean().default(false) }),
    inputSchema: obj({ ids: idsProp, permanent: permanentProp }, ["ids"]),
    run: async (db, c, a) => {
      if (a.permanent) return { trashed: 0, deleted: await purge(db, c.ownerId, a.ids) };
      const { data, error } = await db.from("emails").update({ folder: "trash", custom_folder_id: null }).eq("owner_id", c.ownerId).in("id", a.ids).select("id");
      if (error) throw new Error(error.message);
      return { trashed: data?.length ?? 0, deleted: 0 };
    },
  },
  {
    name: "empty_trash",
    description: "Permanently delete the emails in Trash, up to 500 per call. Call again while more is true.",
    scope: "full",
    schema: z.object({}),
    inputSchema: obj({}),
    run: async (db, c) => {
      const { data, error } = await db.from("emails").select("id").eq("owner_id", c.ownerId).eq("folder", "trash").limit(500);
      if (error) throw new Error(error.message);
      const list = (data ?? []).map((r: any) => String(r.id));
      return { deleted: list.length ? await purge(db, c.ownerId, list) : 0, more: list.length === 500 };
    },
  },
  {
    name: "rename_folder",
    description: "Rename a custom Mail folder.",
    scope: "full",
    schema: z.object({ id: uuid, name: folderName }),
    inputSchema: obj({ id: { type: "string", format: "uuid" }, name: { type: "string", minLength: 1, maxLength: 80 } }, ["id", "name"]),
    run: async (db, c, a) => {
      const { data, error } = await db.from("mail_folders").update({ name: a.name }).eq("owner_id", c.ownerId).eq("id", a.id).select("id,name,parent_id,parent_system").maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Folder not found");
      return { folder: data };
    },
  },
  {
    name: "delete_folder",
    description: "Delete a custom Mail folder and its subfolders. The messages inside are kept and return to the Inbox.",
    scope: "full",
    schema: z.object({ id: uuid }),
    inputSchema: obj({ id: { type: "string", format: "uuid" } }, ["id"]),
    run: async (db, c, a) => {
      const { data, error } = await db.from("mail_folders").delete().eq("owner_id", c.ownerId).eq("id", a.id).select("id");
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error("Folder not found");
      return { deleted: true };
    },
  },
];
