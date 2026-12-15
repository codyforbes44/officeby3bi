/**
 * Durable request limits. Workers keep no memory between requests, so every counter
 * lives in the database and is reached only with the service client.
 * Every guard fails closed: if a counter can't be read, the request is refused.
 */
export type Rule = { limit: number; windowSec: number };
export type PublicLimits = { perCaller: readonly Rule[]; global?: readonly Rule[] };

const HOUR = 3600;
const DAY = 86400;
/** Fixed here so no request can raise them. `global` is a hard ceiling across all callers. */
export const PUBLIC_LIMITS = {
  mapsSearch: { perCaller: [{ limit: 30, windowSec: HOUR }, { limit: 100, windowSec: DAY }], global: [{ limit: 2000, windowSec: DAY }] },
  mapsRoute: { perCaller: [{ limit: 10, windowSec: HOUR }, { limit: 30, windowSec: DAY }], global: [{ limit: 500, windowSec: DAY }] },
  bookingMap: { perCaller: [{ limit: 60, windowSec: HOUR }], global: [{ limit: 2000, windowSec: DAY }] },
  advisor: { perCaller: [{ limit: 5, windowSec: HOUR }, { limit: 15, windowSec: DAY }], global: [{ limit: 60, windowSec: HOUR }, { limit: 300, windowSec: DAY }] },
  inquiry: { perCaller: [{ limit: 5, windowSec: HOUR }, { limit: 20, windowSec: DAY }], global: [{ limit: 60, windowSec: HOUR }, { limit: 300, windowSec: DAY }] },
  signin: { perCaller: [{ limit: 10, windowSec: 600 }, { limit: 50, windowSec: DAY }] },
  meetJoin: { perCaller: [{ limit: 30, windowSec: 600 }, { limit: 300, windowSec: DAY }] },
  booking: { perCaller: [{ limit: 10, windowSec: HOUR }, { limit: 40, windowSec: DAY }] },
  /** Confirmations one typed guest address may receive; past it the booking still goes through, without the email. */
  bookingGuestMail: { perCaller: [{ limit: 3, windowSec: HOUR }, { limit: 10, windowSec: DAY }] },
  /** Times one account may start a fresh claim on the same unproven domain name. */
  domainClaim: { perCaller: [{ limit: 3, windowSec: 30 * DAY }] },
  meetInfo: { perCaller: [{ limit: 120, windowSec: 600 }] },
} as const satisfies Record<string, PublicLimits>;

export class LimitError extends Error {
  constructor(public kind: "limited" | "unavailable") {
    super(kind === "limited" ? "Too many requests. Please try again later." : "This isn't available right now. Please try again later.");
  }
}

type RpcResult = PromiseLike<{ data: unknown; error: unknown }>;
export type PublicQuotaCall = (args: { _bucket: string; _limit: number; _window_seconds: number }) => RpcResult;
export type UserQuotaCall = (args: { _user_id: string; _service: string; _per_minute: number; _per_day: number }) => RpcResult;

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
/** Counters are keyed by a hash, so no address or email is stored in them. */
export async function quotaKey(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))).slice(0, 32);
}

/**
 * The caller's address as set by the hosting edge. Forwarding headers a client can
 * set itself are ignored; IPv6 callers are grouped by network so one device can't
 * rotate through its own range. Without the edge header every caller shares one bucket.
 */
export function callerIp(header: (name: string) => string | null | undefined): string {
  const ip = (header("cf-connecting-ip") ?? "").trim().toLowerCase();
  if (!/^[0-9a-f:.]{3,45}$/.test(ip)) return "unknown";
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}

/** Counts one public request against each caller key, then the shared ceiling. Throws LimitError. */
export async function consumePublicQuota(call: PublicQuotaCall, service: string, callerKeys: readonly string[], limits: PublicLimits) {
  const hit = async (bucket: string, rule: Rule) => {
    const { data, error } = await call({ _bucket: bucket, _limit: rule.limit, _window_seconds: rule.windowSec });
    if (error) {
      console.error(`Limit check failed for ${service}`);
      throw new LimitError("unavailable");
    }
    if (data !== true) throw new LimitError("limited");
  };
  if (!callerKeys.length) throw new LimitError("unavailable");
  for (const key of callerKeys) for (const rule of limits.perCaller) await hit(`${service}:${key}:${rule.windowSec}`, rule);
  for (const rule of limits.global ?? []) await hit(`${service}:all:${rule.windowSec}`, rule);
}

/** Counts one signed-in request for this user. Throws LimitError. */
export async function consumeUserQuota(call: UserQuotaCall, userId: string | null | undefined, service: string, perMinute: number, perDay: number) {
  if (!userId) throw new Error("Unauthorized");
  const { data, error } = await call({ _user_id: userId, _service: service, _per_minute: perMinute, _per_day: perDay });
  if (error) {
    console.error(`Limit check failed for ${service}`);
    throw new LimitError("unavailable");
  }
  if (data !== true) throw new LimitError("limited");
}

/**
 * Guard for a public server function: limits by caller address. `extraKeys` also refuse the request;
 * a key the visitor can type for someone else (an email address) lets them use up that person's
 * allowance, so where that matters count it with `withinNamedQuota` instead.
 */
export async function guardPublic(service: string, limits: PublicLimits, extraKeys: readonly string[] = []) {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ip = callerIp((name) => getRequestHeader(name as never));
  const keys = await Promise.all([`ip:${ip}`, ...extraKeys].map(quotaKey));
  await consumePublicQuota((args) => supabaseAdmin.rpc("consume_public_quota", args), service, keys, limits);
  return { ip };
}

/**
 * Counts against a key that a visitor names (such as a typed email address) without refusing the
 * request. Such a key must never block anyone: whoever typed it first could lock its real holder out.
 * It only answers whether the extra action tied to that key (an email to it) may still happen;
 * false once the limit is passed or when the count can't be made.
 */
export async function withinNamedQuota(service: string, name: string, limits: PublicLimits): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    await consumePublicQuota((args) => supabaseAdmin.rpc("consume_public_quota", args), service, [await quotaKey(name)], limits);
    return true;
  } catch {
    return false;
  }
}

/** Guard for a signed-in server function whose caller was already verified. */
export async function guardUser(userId: string | null | undefined, service: string, perMinute: number, perDay: number) {
  if (!userId) throw new Error("Unauthorized");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await consumeUserQuota((args) => supabaseAdmin.rpc("consume_service_quota", args), userId, service, perMinute, perDay);
}
