import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: any; userId: string };

async function adminClient(context: Ctx) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !isAdmin) throw new Error("Forbidden: admin only");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const isAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    return { admin: !!data };
  });

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await adminClient(context as Ctx);
    const count = async (t: string, f?: (q: any) => any) => {
      let q = db.from(t as any).select("id", { count: "exact", head: true });
      if (f) q = f(q);
      const { count: c } = await q;
      return c ?? 0;
    };
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const [users, domains, verifiedDomains, mailboxes, aliases, emails, received7d, sent7d, bounced, attachments, gmailConnections, spam, unsubscribed] = await Promise.all([
      db.auth.admin.listUsers({ page: 1, perPage: 1000 }).then((r: any) => r.data?.users.length ?? 0),
      count("domains"),
      count("domains", (q) => q.in("status", ["verified", "partially_verified"])),
      count("mailboxes"),
      count("mailbox_aliases"),
      count("emails"),
      count("emails", (q) => q.eq("folder", "inbox").gte("created_at", since)),
      count("emails", (q) => q.eq("folder", "sent").gte("created_at", since)),
      count("emails", (q) => q.in("delivery_status", ["bounced", "failed", "complained"])),
      count("email_attachments"),
      count("app_user_connections"),
      count("emails", (q) => q.eq("folder", "spam")),
      count("emails", (q) => q.not("unsubscribed_at", "is", null)),
    ]);
    return { users, domains, verifiedDomains, mailboxes, aliases, emails, received7d, sent7d, bounced, attachments, gmailConnections, spam, unsubscribed };
  });

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await adminClient(context as Ctx);
    const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw new Error(error.message);
    const [{ data: roles }, { data: doms }, { data: mbs }, { data: gm }] = await Promise.all([
      db.from("user_roles").select("user_id,role"),
      db.from("domains").select("owner_id"),
      db.from("mailboxes").select("owner_id"),
      db.from("app_user_connections").select("user_id"),
    ]);
    const tally = (rows: any[] | null, k: string, id: string) => (rows ?? []).filter((r) => r[k] === id).length;
    return data.users.map((u) => ({
      id: u.id,
      email: u.email ?? "",
      provider: (u.app_metadata?.providers as string[] | undefined)?.join(", ") ?? u.app_metadata?.provider ?? "email",
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at ?? null,
      banned: !!(u as any).banned_until && new Date((u as any).banned_until) > new Date(),
      admin: (roles ?? []).some((r: any) => r.user_id === u.id && r.role === "admin"),
      domains: tally(doms, "owner_id", u.id),
      mailboxes: tally(mbs, "owner_id", u.id),
      gmail: tally(gm, "user_id", u.id) > 0,
    }));
  });

export const adminSetRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), admin: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context as Ctx);
    if (!data.admin && data.userId === context.userId) throw new Error("You can't remove your own admin role");
    if (data.admin) {
      const { error } = await db.from("user_roles").upsert({ user_id: data.userId, role: "admin" }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await db.from("user_roles").delete().eq("user_id", data.userId).eq("role", "admin");
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const adminSetBanned = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), banned: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context as Ctx);
    if (data.userId === context.userId) throw new Error("You can't suspend yourself");
    const { error } = await db.auth.admin.updateUserById(data.userId, { ban_duration: data.banned ? "876000h" : "none" } as any);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context as Ctx);
    if (data.userId === context.userId) throw new Error("You can't delete yourself");
    const id = data.userId;
    const { data: files } = await db.from("email_attachments").select("storage_path").eq("owner_id", id);
    if (files?.length) await db.storage.from("attachments").remove(files.map((f: any) => f.storage_path));
    await db.from("email_attachments").delete().eq("owner_id", id);
    await db.from("emails").delete().eq("owner_id", id);
    await db.from("profiles").update({ default_mailbox_id: null }).eq("id", id);
    await db.from("mailbox_aliases").delete().eq("owner_id", id);
    await db.from("mailboxes").delete().eq("owner_id", id);
    await db.from("domains").delete().eq("owner_id", id);
    await db.from("app_user_connections").delete().eq("user_id", id);
    await db.from("user_roles").delete().eq("user_id", id);
    await db.from("profiles").delete().eq("id", id);
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function emailMap(db: any) {
  const { data } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return new Map<string, string>((data?.users ?? []).map((u: any) => [u.id, u.email ?? ""]));
}

export const adminListDomains = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await adminClient(context as Ctx);
    const owners = await emailMap(db);
    const { data, error } = await db.from("domains").select("id,name,status,owner_id,provider_id,created_at").order("name");
    if (error) throw new Error(error.message);
    const { data: mbs } = await db.from("mailboxes").select("domain_id");
    return (data ?? []).map((d: any) => ({
      ...d,
      owner: owners.get(d.owner_id) ?? d.owner_id,
      mailboxes: (mbs ?? []).filter((m: any) => m.domain_id === d.id).length,
    }));
  });

export const adminRecheckDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context as Ctx);
    const { resendFetch } = await import("./resend.server");
    const { data: dom } = await db.from("domains").select("provider_id,status").eq("id", data.id).single();
    if (!dom?.provider_id) throw new Error("Domain isn't linked to Resend");
    if (dom.status !== "verified") await resendFetch(`/domains/${dom.provider_id}/verify`, { method: "POST" });
    const r = await resendFetch<{ status: string; records: unknown[] }>(`/domains/${dom.provider_id}`);
    await db.from("domains").update({ status: r.status, records: r.records as any }).eq("id", data.id);
    return { status: r.status };
  });

export const adminListMailboxes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await adminClient(context as Ctx);
    const owners = await emailMap(db);
    const [{ data: mbs }, { data: als }] = await Promise.all([
      db.from("mailboxes").select("id,address,display_name,owner_id,created_at,domains(name,status)").order("address"),
      db.from("mailbox_aliases").select("id,address,mailbox_id,owner_id,created_at").order("address"),
    ]);
    return {
      mailboxes: (mbs ?? []).map((m: any) => ({ ...m, owner: owners.get(m.owner_id) ?? m.owner_id })),
      aliases: (als ?? []).map((a: any) => ({
        ...a,
        owner: owners.get(a.owner_id) ?? a.owner_id,
        target: (mbs ?? []).find((m: any) => m.id === a.mailbox_id)?.address ?? "—",
      })),
    };
  });

export const adminDeleteMailbox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), kind: z.enum(["mailbox", "alias"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context as Ctx);
    if (data.kind === "alias") {
      await db.from("emails").update({ alias_id: null }).eq("alias_id", data.id);
      const { error } = await db.from("mailbox_aliases").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    } else {
      const { count } = await db.from("mailbox_aliases").select("id", { count: "exact", head: true }).eq("mailbox_id", data.id);
      if (count) throw new Error("Remove this address's aliases first");
      await db.from("emails").update({ mailbox_id: null }).eq("mailbox_id", data.id);
      await db.from("profiles").update({ default_mailbox_id: null }).eq("default_mailbox_id", data.id);
      const { error } = await db.from("mailboxes").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const adminListEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ q: z.string().max(200).optional(), folder: z.string().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context as Ctx);
    const owners = await emailMap(db);
    let q = db
      .from("emails")
      .select("id,owner_id,folder,from_address,to_addresses,subject,delivery_status,created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (data.folder && data.folder !== "all") q = q.eq("folder", data.folder as any);
    if (data.q) {
      const s = data.q.replace(/[%,()]/g, "");
      q = q.or(`subject.ilike.%${s}%,from_address.ilike.%${s}%`);
    }
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r: any) => ({ ...r, owner: owners.get(r.owner_id) ?? r.owner_id }));
  });

export const adminResendStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await adminClient(context as Ctx);
    const { resendFetch } = await import("./resend.server");
    const safe = async <T,>(p: string): Promise<T | null> => {
      try { return await resendFetch<T>(p); } catch { return null; }
    };
    const domains = await safe<{ data: { id: string; name: string; status: string; region?: string; created_at: string }[] }>("/domains");
    const webhooks = await safe<{ data: { id: string; endpoint: string; status?: string; events?: string[] }[] }>("/webhooks");
    return {
      domains: domains?.data ?? [],
      webhooks: (webhooks?.data ?? []).map((w) => ({ id: w.id, endpoint: w.endpoint, status: w.status ?? "unknown", events: w.events ?? [] })),
    };
  });
