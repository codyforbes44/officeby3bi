import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isoDateTime } from "./iso-datetime";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const uuid = z.string().uuid();
const COLS = "id,owner_id,parent_id,kind,name,mime,size,storage_path,starred,trashed_at,created_at,updated_at";

async function emailsFor(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const { admin } = await import("./drive.server");
  const db = await admin();
  const { data } = await db.from("profiles").select("id,email").in("id", ids);
  return new Map((data ?? []).map((p) => [p.id, p.email ?? ""]));
}

export const shareItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ itemId: uuid, email: z.string().email().max(255), role: z.enum(["viewer", "editor"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: item } = await context.supabase.from("drive_items").select("id,owner_id").eq("id", data.itemId).maybeSingle();
    if (!item || item.owner_id !== context.userId) throw new Error("Only the owner can share this item.");
    // Looking up an address tells the caller whether an account uses it, so lookups are counted per user.
    const { guardUser } = await import("./quota.server");
    try {
      await guardUser(context.userId, "drive_share", 10, 100);
    } catch {
      throw new Error("You're sharing very quickly. Please try again in a minute.");
    }
    const { admin } = await import("./drive.server");
    const db = await admin();
    // Matched as a literal address (pattern characters escaped). The profile address is the sign-in
    // address and can't be set by its holder (profiles_email_guard), so nobody can claim someone else's.
    const literal = data.email.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
    const { data: prof } = await db.from("profiles").select("id").ilike("email", literal).limit(1).maybeSingle();
    if (!prof) throw new Error("No 3ʙɪ account uses that email yet.");
    if (prof.id === context.userId) throw new Error("That's you — you already own this.");
    const { error } = await context.supabase.from("drive_shares")
      .upsert({ item_id: data.itemId, owner_id: context.userId, user_id: prof.id, role: data.role }, { onConflict: "item_id,user_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listShares = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ itemId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("drive_shares").select("id,user_id,role").eq("item_id", data.itemId).eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    const emails = await emailsFor((rows ?? []).map((r) => r.user_id));
    return (rows ?? []).map((r) => ({ id: r.id, role: r.role, email: emails.get(r.user_id) ?? "Unknown" }));
  });

export const sharedWithMe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: shares, error } = await context.supabase.from("drive_shares").select("item_id,role,owner_id").eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    if (!shares?.length) return [];
    const { data: items } = await context.supabase.from("drive_items").select(COLS).in("id", shares.map((s) => s.item_id)).is("trashed_at", null);
    const emails = await emailsFor([...new Set(shares.map((s) => s.owner_id))]);
    return (items ?? []).map((i) => {
      const s = shares.find((x) => x.item_id === i.id)!;
      return { ...i, role: s.role, ownerEmail: emails.get(i.owner_id) ?? "" };
    });
  });

export const createLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    itemId: uuid, password: z.string().min(4).max(128).optional(), expiresAt: isoDateTime().optional(), allowDownload: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: item } = await context.supabase.from("drive_items").select("id,owner_id").eq("id", data.itemId).maybeSingle();
    if (!item || item.owner_id !== context.userId) throw new Error("Only the owner can create a link.");
    const { admin, sha256, newToken, hashPassword } = await import("./drive.server");
    const token = newToken();
    const db = await admin();
    const { error } = await db.from("drive_links").insert({
      item_id: data.itemId, owner_id: context.userId, token_hash: sha256(token),
      password_hash: data.password ? hashPassword(data.password) : null, expires_at: data.expiresAt ?? null, allow_download: data.allowDownload,
    });
    if (error) throw new Error(error.message);
    return { token };
  });

/**
 * Address for opening one file the caller can read. The address is a signed ticket, not a storage
 * link: access is checked again on every request, so a removed share stops working straight away.
 */
export const getFileUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ itemId: uuid, download: z.boolean().default(false) }).strict().parse(d))
  .handler(async ({ data, context }) => {
    // Read through the caller's own session, so only items they may see resolve.
    const { data: item } = await context.supabase.from("drive_items").select("id,kind,storage_path").eq("id", data.itemId).maybeSingle();
    if (!item || item.kind !== "file" || !item.storage_path) throw new Error("File not found");
    const { signFileTicket, fileTicketPath } = await import("./drive-ticket.server");
    const ticket = await signFileTicket({ k: "user", s: context.userId, i: item.id, ...(data.download ? { d: 1 as const } : {}) }, 3600);
    return { path: fileTicketPath(ticket) };
  });

/** Public: resolves a share link. Returns only the linked item and items beneath it. */
export const openPublicLink = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().regex(/^[a-f0-9]{48}$/), password: z.string().max(128).optional(), folderId: uuid.optional() }).parse(d))
  .handler(async ({ data }) => {
    const { admin, sha256, checkPassword } = await import("./drive.server");
    const db = await admin();
    const { data: link } = await db.from("drive_links").select("*").eq("token_hash", sha256(data.token)).maybeSingle();
    if (!link || link.revoked_at || (link.expires_at && new Date(link.expires_at) < new Date())) return { status: "gone" as const };
    if (link.password_hash && (!data.password || !checkPassword(data.password, link.password_hash))) {
      return { status: "password" as const, wrong: !!data.password };
    }
    const { data: root } = await db.from("drive_items").select(COLS).eq("id", link.item_id).maybeSingle();
    // A link only opens an item its own creator owns, so a tampered link row can't reach someone else's files.
    if (!root || root.trashed_at || root.owner_id !== link.owner_id) return { status: "gone" as const };
    let current = root;
    const trail: { id: string; name: string }[] = [{ id: root.id, name: root.name }];
    if (data.folderId && data.folderId !== root.id) {
      const { data: sub } = await db.rpc("drive_subtree", { _root: root.id });
      const map = new Map((sub ?? []).map((r: any) => [r.id, r]));
      const f: any = map.get(data.folderId);
      if (!f || f.kind !== "folder") return { status: "gone" as const };
      const chain: any[] = [];
      for (let c: any = f; c && c.id !== root.id; c = map.get(c.parent_id)) chain.unshift(c);
      trail.push(...chain.map((c) => ({ id: c.id, name: c.name })));
      const { data: cur } = await db.from("drive_items").select(COLS).eq("id", f.id).single();
      current = cur!;
    }
    // Files open through tickets tied to this link, re-checked on every request: revoking the link,
    // letting it expire, turning off downloads or trashing the file takes effect at once.
    const { signFileTicket, fileTicketPath } = await import("./drive-ticket.server");
    const sign = async (it: { id: string; storage_path: string | null }) => {
      if (!it.storage_path) return { view: null, download: null };
      const view = fileTicketPath(await signFileTicket({ k: "link", s: link.id, i: it.id }, 3600));
      const download = link.allow_download ? fileTicketPath(await signFileTicket({ k: "link", s: link.id, i: it.id, d: 1 }, 3600)) : null;
      return { view, download };
    };
    const pub = (it: any) => ({ id: it.id, kind: it.kind, name: it.name, mime: it.mime, size: it.size, updated_at: it.updated_at });
    if (current.kind === "file") return { status: "ok" as const, trail, item: { ...pub(current), ...(await sign(current)) }, children: [] };
    const { data: kids } = await db.from("drive_items").select(COLS).eq("parent_id", current.id).is("trashed_at", null).order("kind", { ascending: false }).order("name").limit(500);
    const children = await Promise.all((kids ?? []).map(async (k) => ({ ...pub(k), ...(await sign(k)) })));
    return { status: "ok" as const, trail, item: { ...pub(current), view: null, download: null }, children };
  });
