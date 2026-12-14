/**
 * Trusted state for mail domains. `domains` rows are editable by their owner, so
 * ownership, the provider link and the verified status are read from the
 * server-only `mail_domain_registry` instead; `domains` only holds a display copy.
 */
import { resendFetch, type ResendDomain } from "./resend.server";

// "partially_verified" = sending records OK, only the incoming-mail record is missing.
export const SENDABLE = new Set(["verified", "partially_verified"]);

export type DomainRecord = { name: string; owner_id: string; provider_id: string; status: string; domain_id: string | null };
const COLS = "name,owner_id,provider_id,status,domain_id";

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** The domain part of a plain address, or null when it isn't one. */
export function addressDomain(address: string): string | null {
  const a = String(address ?? "").trim().toLowerCase();
  const at = a.lastIndexOf("@");
  if (at < 1 || a.indexOf("@") !== at || at === a.length - 1 || /\s/.test(a)) return null;
  return a.slice(at + 1);
}

export async function registryFor(domainId: string | null | undefined): Promise<DomainRecord | null> {
  if (!domainId) return null;
  const { data } = await (await db()).from("mail_domain_registry").select(COLS).eq("domain_id", domainId).maybeSingle();
  return (data as DomainRecord | null) ?? null;
}

/** True only when the server's own record says this address sits on a domain that may send. */
export async function canSendFrom(domainId: string | null | undefined, address: string): Promise<boolean> {
  const record = await registryFor(domainId);
  return !!record && SENDABLE.has(record.status) && addressDomain(address) === record.name;
}

const sameName = (d: ResendDomain, name: string) => typeof d?.name === "string" && d.name.toLowerCase() === name;
const NOT_FOUND = "Domain not found";

/**
 * Links a domain row to the mail provider for its owner. A domain the provider already
 * knows is never handed to a new account: only its recorded owner or an admin may connect it,
 * so removing and re-adding a name can't pass someone else's verification on.
 */
export async function linkDomain(o: { ownerId: string; isAdmin: boolean; row: { id: string; name: string } }): Promise<ResendDomain> {
  const admin = await db();
  const name = o.row.name.trim().toLowerCase();
  const { data: known } = await admin.from("mail_domain_registry").select(COLS).eq("name", name).maybeSingle();
  if (known) {
    if (known.owner_id !== o.ownerId && !o.isAdmin) throw new Error("That domain belongs to another account.");
    const d = await resendFetch<ResendDomain>(`/domains/${known.provider_id}`);
    if (!sameName(d, name)) throw new Error(NOT_FOUND);
    const { error } = await admin.from("mail_domain_registry")
      .update({ owner_id: o.ownerId, domain_id: o.row.id, status: d.status, checked_at: new Date().toISOString() }).eq("name", name);
    if (error) throw new Error("Couldn't connect that domain. Please try again.");
    return d;
  }
  const list = await resendFetch<{ data?: ResendDomain[] }>("/domains");
  const existing = list.data?.find((x) => sameName(x, name));
  if (existing && !o.isAdmin) throw new Error("That domain is already set up with the mail service. Contact support to connect it to your account.");
  const d = existing
    ? await resendFetch<ResendDomain>(`/domains/${existing.id}`)
    : await resendFetch<ResendDomain>("/domains", {
        method: "POST",
        body: JSON.stringify({ name, capabilities: { sending: "enabled", receiving: "enabled" } }),
      });
  if (!d?.id || !sameName(d, name)) throw new Error(NOT_FOUND);
  const { error } = await admin.from("mail_domain_registry")
    .insert({ name, owner_id: o.ownerId, provider_id: d.id, status: d.status, domain_id: o.row.id });
  if (error) throw new Error("That domain is already added.");
  return d;
}

/** Writes the provider's answer to the trusted record and the display copy. */
export async function saveDomainState(domainId: string, d: ResendDomain) {
  const admin = await db();
  const { error } = await admin.from("mail_domain_registry")
    .update({ status: d.status, checked_at: new Date().toISOString() }).eq("domain_id", domainId);
  if (error) throw new Error("Couldn't save the domain status. Please try again.");
  await admin.from("domains").update({ status: d.status, records: [...(d.records ?? [])] as never, provider_id: d.id }).eq("id", domainId);
}

/**
 * Re-checks a domain with the provider. The provider record is chosen from the trusted
 * registry and must carry the same name, so a row can never point the check at another domain.
 */
export async function recheckDomain(o: { userId: string; isAdmin: boolean; row: { id: string; name: string; owner_id: string } }): Promise<ResendDomain> {
  if (o.row.owner_id !== o.userId && !o.isAdmin) throw new Error(NOT_FOUND);
  const name = o.row.name.trim().toLowerCase();
  const record = await registryFor(o.row.id);
  let d: ResendDomain;
  if (!record) {
    d = await linkDomain({ ownerId: o.row.owner_id, isAdmin: o.isAdmin, row: o.row });
  } else {
    if (record.name !== name || record.owner_id !== o.row.owner_id) throw new Error(NOT_FOUND);
    d = await resendFetch<ResendDomain>(`/domains/${record.provider_id}`);
    if (!sameName(d, name)) throw new Error(NOT_FOUND);
  }
  // Only ask for a re-check when not already verified; a re-check briefly flips status to "pending" and pauses sending.
  if (d.status !== "verified") {
    await resendFetch(`/domains/${d.id}/verify`, { method: "POST" }).catch(() => null);
    d = await resendFetch<ResendDomain>(`/domains/${d.id}`);
    if (!sameName(d, name)) throw new Error(NOT_FOUND);
  }
  await saveDomainState(o.row.id, d);
  return d;
}

/** Keeps the ownership record when a domain is removed from the app, without a live row. */
export async function unlinkDomain(domainId: string) {
  await (await db()).from("mail_domain_registry").update({ domain_id: null }).eq("domain_id", domainId);
}
