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
