/**
 * Trusted state for mail domains. `domains` rows are editable by their owner, so
 * ownership, the provider link and the verified status are read from the
 * server-only `mail_domain_registry` instead; `domains` only holds a display copy.
 */
import { resendFetch, type ResendDomain } from "./resend.server";

// "partially_verified" = sending records OK, only the incoming-mail record is missing.
export const SENDABLE = new Set(["verified", "partially_verified"]);

export type DomainRecord = { name: string; owner_id: string; provider_id: string; status: string; domain_id: string | null; verified_at: string | null; created_at: string };
const COLS = "name,owner_id,provider_id,status,domain_id,verified_at,created_at";

/**
 * Adding a name proves nothing, so a claim that was never proven (its DNS records never checked out)
 * must not keep the name from the person who controls it. An unproven claim is held for `holdMs`,
 * long enough to publish DNS records; after that another account may take the name, and gets a fresh
 * provider record with new keys so nothing the earlier claimant saw helps them. One account may hold
 * `pendingMax` unproven names and start a claim on the same name a few times a month (quota.server.ts),
 * so a name can't be held by re-adding it. A proven domain is never released this way.
 */
export const CLAIM = { holdMs: 24 * 3600_000, pendingMax: 5 } as const;
const TAKEN = "That domain belongs to another account.";
const HELD = "Another account added that domain less than a day ago. If it's yours, try again tomorrow.";
const BUSY = "Couldn't check that domain right now. Please try again.";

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

/** The provider's record, or null when the provider no longer has it. Any other failure throws. */
async function providerDomain(id: string): Promise<ResendDomain | null> {
  try {
    return await resendFetch<ResendDomain>(`/domains/${id}`);
  } catch (e) {
    if (e instanceof Error && /\(404\)/.test(e.message)) return null;
    throw new Error(BUSY);
  }
}

/** Removes an unproven claim everywhere: provider record, trusted record, and the claimant's display rows. */
async function dropUnprovenClaim(known: DomainRecord, live: ResendDomain | null) {
  const admin = await db();
  if (live) {
    try { await resendFetch(`/domains/${known.provider_id}`, { method: "DELETE" }); } catch { throw new Error(BUSY); }
  }
  const { error } = await admin.from("mail_domain_registry").delete().eq("name", known.name).eq("owner_id", known.owner_id).is("verified_at", null);
  if (error) throw new Error(BUSY);
  if (!known.domain_id) return;
  // A domain that never verified has neither sent nor received mail; its addresses were placeholders.
  const { data: boxes } = await admin.from("mailboxes").select("id").eq("domain_id", known.domain_id);
  const boxIds = (boxes ?? []).map((b) => b.id);
  const { data: aliases } = await admin.from("mailbox_aliases").select("id").eq("domain_id", known.domain_id);
  const aliasIds = (aliases ?? []).map((a) => a.id);
  if (aliasIds.length) await admin.from("emails").update({ alias_id: null }).in("alias_id", aliasIds);
  if (boxIds.length) {
    await admin.from("emails").update({ mailbox_id: null }).in("mailbox_id", boxIds);
    await admin.from("profiles").update({ default_mailbox_id: null }).in("default_mailbox_id", boxIds);
  }
  await admin.from("domains").delete().eq("id", known.domain_id).eq("owner_id", known.owner_id);
}

/**
 * Called before an account adds a name. Does nothing when the name is free or already theirs;
 * refuses when another account proved it or added it within the hold period; otherwise releases
 * the other account's unproven claim so the caller can start their own.
 */
export async function releaseUnprovenClaim(name: string, ownerId: string) {
  const admin = await db();
  const { data } = await admin.from("mail_domain_registry").select(COLS).eq("name", name).maybeSingle();
  const known = data as DomainRecord | null;
  if (!known || known.owner_id === ownerId) return;
  if (known.verified_at || SENDABLE.has(known.status)) throw new Error(TAKEN);
  const live = await providerDomain(known.provider_id);
  if (live && !sameName(live, name)) throw new Error(BUSY);
  if (live && SENDABLE.has(live.status)) {
    // Proven since the last check: record it and keep it with its owner.
    await admin.from("mail_domain_registry").update({ status: live.status, verified_at: new Date().toISOString(), checked_at: new Date().toISOString() }).eq("name", name);
    throw new Error(TAKEN);
  }
  const age = Date.now() - new Date(known.created_at).getTime();
  if (!(age >= CLAIM.holdMs)) throw new Error(HELD);
  await dropUnprovenClaim(known, live);
}

/** Limits on starting a fresh claim, so names can't be collected or held by re-adding them. */
async function assertMayClaim(ownerId: string, name: string) {
  const admin = await db();
  const { data: pending, error } = await admin.from("mail_domain_registry").select("name").eq("owner_id", ownerId).is("verified_at", null);
  if (error) throw new Error(BUSY);
  if ((pending ?? []).length >= CLAIM.pendingMax) throw new Error(`You have ${CLAIM.pendingMax} domains waiting for their DNS records. Finish or remove one before adding another.`);
  const { withinNamedQuota, PUBLIC_LIMITS } = await import("./quota.server");
  if (!(await withinNamedQuota("domain_claim", `${ownerId}:${name}`, PUBLIC_LIMITS.domainClaim))) {
    throw new Error("You've added that domain several times recently. Please contact support to connect it.");
  }
}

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
    if (known.owner_id !== o.ownerId && !o.isAdmin) throw new Error(TAKEN);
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
  if (!o.isAdmin) await assertMayClaim(o.ownerId, name);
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
  // The first time the provider confirms the records, the claim becomes proven and can no longer be released.
  if (SENDABLE.has(d.status)) {
    await admin.from("mail_domain_registry").update({ verified_at: new Date().toISOString() }).eq("domain_id", domainId).is("verified_at", null);
  }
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

/**
 * Called after a domain is removed from the app, with the trusted record read before the removal.
 * A proven domain keeps its ownership record (without a live row), so nobody else can pick up its
 * verification; an unproven one is released completely.
 */
export async function unlinkDomain(record: DomainRecord | null) {
  if (!record) return;
  const admin = await db();
  const keep = (extra: Record<string, string> = {}) =>
    admin.from("mail_domain_registry").update({ domain_id: null, ...extra }).eq("name", record.name).eq("owner_id", record.owner_id);
  if (record.verified_at || SENDABLE.has(record.status)) return void (await keep());
  try {
    const live = await providerDomain(record.provider_id);
    if (live && SENDABLE.has(live.status)) return void (await keep({ status: live.status, verified_at: new Date().toISOString() }));
    await dropUnprovenClaim({ ...record, domain_id: null }, live && sameName(live, record.name) ? live : null);
  } catch {
    await keep();
  }
}
