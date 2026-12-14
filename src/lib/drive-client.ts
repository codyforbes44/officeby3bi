// tus-js-client and fflate are loaded on demand in the browser: tus's Node build pulls in fs and crashes the server.
import { supabase } from "@/integrations/supabase/client";
import { getFileUrl } from "./drive.functions";

export type DriveItem = {
  id: string; owner_id: string; parent_id: string | null; kind: "file" | "folder"; name: string; mime: string | null;
  size: number; storage_path: string | null; starred: boolean; trashed_at: string | null; created_at: string; updated_at: string;
};
export const ITEM_COLS = "id,owner_id,parent_id,kind,name,mime,size,storage_path,starred,trashed_at,created_at,updated_at";

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  const u = ["KB", "MB", "GB", "TB"];
  let v = n / 1024, i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${u[i]}`;
}

export type PreviewKind = "image" | "video" | "audio" | "pdf" | "text" | "office" | "none";
const TEXT_EXT = /\.(txt|md|csv|json|xml|ya?ml|toml|log|ini|html?|css|js|jsx|ts|tsx|py|rb|go|rs|java|c|cpp|h|sh|sql)$/i;
const OFFICE_EXT = /\.(docx?|xlsx?|pptx?)$/i;
export function previewKind(name: string, mime: string | null): PreviewKind {
  const m = mime ?? "";
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  if (m === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  if (OFFICE_EXT.test(name)) return "office";
  if (m.startsWith("text/") || TEXT_EXT.test(name)) return "text";
  return "none";
}
const absolute = (url: string) => (typeof window === "undefined" ? url : new URL(url, window.location.origin).href);
export const officeViewer = (url: string) => `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absolute(url))}`;

/** Address for opening a file by its item ID. Access is re-checked by the server each time it is used. */
export async function signedUrl(itemId: string, opts?: { download?: boolean }) {
  const { path } = await getFileUrl({ data: { itemId, download: !!opts?.download } });
  return absolute(path);
}

/** A file's bytes, fetched through the access-checked file address (never straight from storage). */
export async function fetchFileBlob(itemId: string): Promise<Blob> {
  const res = await fetch(await signedUrl(itemId), { credentials: "omit", cache: "no-store" });
  if (!res.ok) throw new Error("Couldn't open that file");
  return res.blob();
}

/** Creates the item row, then uploads bytes resumably (TUS) with progress. */
export async function uploadFile(file: File | Blob, name: string, parentId: string | null, ownerId: string, onProgress?: (p: number) => void) {
  const { data: sess } = await supabase.auth.getSession();
  const token = sess.session?.access_token;
  if (!token) throw new Error("Please sign in again");
  const id = crypto.randomUUID();
  const path = `${ownerId}/${id}`;
  const mime = file.type || "application/octet-stream";
  const { error } = await supabase.from("drive_items").insert({ id, owner_id: ownerId, parent_id: parentId, kind: "file", name: name.slice(0, 255), mime, size: file.size, storage_path: path });
  if (error) throw new Error(error.message);
  try {
    const { Upload } = await import("tus-js-client");
    await new Promise<void>((resolve, reject) => {
      const up = new Upload(file, {
        endpoint: `${import.meta.env['VITE_SUPABASE_URL']}/storage/v1/upload/resumable`,
        retryDelays: [0, 2000, 5000, 10000],
        headers: { authorization: `Bearer ${token}`, apikey: import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'], "x-upsert": "false" },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        metadata: { bucketName: "drive", objectName: path, contentType: mime, cacheControl: "3600" },
        chunkSize: 6 * 1024 * 1024,
        onError: reject,
        onProgress: (sent, total) => onProgress?.(total ? sent / total : 0),
        onSuccess: () => resolve(),
      });
      up.findPreviousUploads().then((prev) => { if (prev[0]) up.resumeFromPreviousUpload(prev[0]); up.start(); });
    });
  } catch (e) {
    await supabase.from("drive_items").delete().eq("id", id);
    throw e instanceof Error ? e : new Error("Upload failed");
  }
  return id;
}

export async function createFolder(name: string, parentId: string | null, ownerId: string) {
  const id = crypto.randomUUID();
  const { error } = await supabase.from("drive_items").insert({ id, owner_id: ownerId, parent_id: parentId, kind: "folder", name: name.slice(0, 255) });
  if (error) throw new Error(error.message);
  return id;
}

type Sub = { id: string; parent_id: string | null; kind: string; name: string; storage_path: string | null; size: number };
async function subtree(id: string): Promise<Sub[]> {
  const { data, error } = await supabase.rpc("drive_subtree", { _root: id });
  if (error) throw new Error(error.message);
  return (data ?? []) as Sub[];
}

/** Deletes files from storage first (policy needs the row), then the rows. */
export async function deleteForever(id: string) {
  const rows = await subtree(id);
  const paths = rows.filter((r) => r.storage_path).map((r) => r.storage_path!);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from("drive").remove(paths.slice(i, i + 100));
    if (error) throw new Error(error.message);
  }
  const { error } = await supabase.from("drive_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function copyFile(item: DriveItem, ownerId: string, parentId: string | null) {
  const data = await fetchFileBlob(item.id).catch(() => { throw new Error("Copy failed"); });
  return uploadFile(new File([data], item.name, { type: item.mime ?? "" }), `Copy of ${item.name}`, parentId, ownerId);
}

function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export async function downloadItems(items: DriveItem[]) {
  if (items.length === 1 && items[0]!.kind === "file") {
    window.location.href = await signedUrl(items[0]!.id, { download: true });
    return;
  }
  const files: Record<string, Uint8Array> = {};
  for (const it of items) {
    const rows = await subtree(it.id);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const pathOf = (r: Sub): string => (r.id === it.id || !r.parent_id || !byId.has(r.parent_id) ? r.name : `${pathOf(byId.get(r.parent_id)!)}/${r.name}`);
    for (const r of rows) {
      if (r.kind !== "file" || !r.storage_path) continue;
      const data = await fetchFileBlob(r.id).catch(() => null);
      if (data) {
        let p = pathOf(r);
        while (files[p]) p = `${p} (1)`;
        files[p] = new Uint8Array(await data.arrayBuffer());
      }
    }
  }
  const name = items.length === 1 ? `${items[0]!.name}.zip` : "3bi-drive.zip";
  const { zipSync } = await import("fflate");
  saveBlob(new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }), name);
}
