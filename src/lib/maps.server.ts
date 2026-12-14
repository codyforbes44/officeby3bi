// Server-side Mapbox calls through the connector gateway with the secret (sk.) token.
const GATEWAY_URL = "https://connector-gateway.lovable.dev/mapbox";
const cache = new Map<string, { at: number; v: unknown }>();
const TTL = 10 * 60 * 1000;

export async function mapboxServer(path: string, params: Record<string, string>): Promise<any> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const mapboxKey = process.env["MAPBOX_API_KEY"];
  if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");
  if (!mapboxKey) throw new Error("MAPBOX_API_KEY is not configured");
  const u = new URL(GATEWAY_URL + path);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  const key = u.toString();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.v;
  const r = await fetch(u, { headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": mapboxKey } });
  if (!r.ok) {
    const body = await r.text();
    console.error(`Mapbox request failed [${r.status}]: ${body}`);
    throw new Error(`Maps service error (${r.status})`);
  }
  const j = await r.json();
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), v: j });
  return j;
}

/** Per-user ceilings for the metered Mapbox calls; fixed here so no request can raise them. */
export const MAPS_LIMITS = {
  search: { perMinute: 90, perDay: 3000 },
  route: { perMinute: 30, perDay: 600 },
} as const;
export type MapsService = keyof typeof MAPS_LIMITS;

type QuotaArgs = { _user_id: string; _service: string; _per_minute: number; _per_day: number };
type QuotaCall = (args: QuotaArgs) => PromiseLike<{ data: unknown; error: unknown }>;

/** Counts one call for this user and refuses it past the limit. Fails closed when the counter can't be reached. */
export async function consumeMapsQuota(call: QuotaCall, userId: string | null | undefined, service: MapsService) {
  if (!userId) throw new Error("Unauthorized");
  const limit = MAPS_LIMITS[service];
  const { data, error } = await call({ _user_id: userId, _service: `maps_${service}`, _per_minute: limit.perMinute, _per_day: limit.perDay });
  if (error) {
    console.error("Maps quota check failed", error);
    throw new Error("Maps is unavailable right now.");
  }
  if (data !== true) throw new Error("Maps limit reached. Try again in a minute.");
}

/** The counter lives in a server-only table, so it is reached with the service client after the caller's session was verified. */
export async function guardMaps(userId: string | null | undefined, service: MapsService) {
  if (!userId) throw new Error("Unauthorized");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await consumeMapsQuota((args) => supabaseAdmin.rpc("consume_service_quota", args), userId, service);
}
