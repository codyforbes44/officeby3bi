import { z } from "zod";

export const systemFolderIds = ["inbox", "sent", "drafts", "archive", "spam", "trash"] as const;
export const mailFolderDestination = z.union([z.enum(systemFolderIds), z.string().uuid()]);
export const folderName = z.string().trim().min(1).max(80);
export type MailFolder = { id: string; name: string; parent_id: string | null; parent_system: string | null };
export function folderPath(id: string, folders: MailFolder[], seen = new Set<string>()): string {
  const folder = folders.find((f) => f.id === id);
  if (!folder || seen.has(id)) return id;
  seen.add(id);
  const parent = folder.parent_id ? folderPath(folder.parent_id, folders, seen) : folder.parent_system === "inbox" ? "Inbox" : "";
  return parent ? `${parent} / ${folder.name}` : folder.name;
}
export function folderPatch(destination: string) {
  const parsed = mailFolderDestination.parse(destination);
  return systemFolderIds.some((id) => id === parsed)
    ? { folder: parsed as typeof systemFolderIds[number], custom_folder_id: null }
    : { folder: "inbox" as const, custom_folder_id: parsed };
}