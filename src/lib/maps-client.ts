/**
 * Mapbox search + directions, called from the browser with the public (pk.) token.
 * Same call shape as a server function: fn({ data }).
 */
export type Place = { name: string; detail: string; lat: number; lng: number };
export type RouteStep = { text: string; distance: number };
export type RouteResult = { distance: number; duration: number; coords: [number, number][]; steps: RouteStep[] };

const token = () => import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string;
const cache = new Map<string, unknown>();

async function mapbox(path: string, params: Record<string, string>): Promise<any> {
  const u = new URL("https://api.mapbox.com" + path);
  Object.entries({ ...params, access_token: token() }).forEach(([k, v]) => u.searchParams.set(k, v));
  const key = u.toString();
  if (cache.has(key)) return cache.get(key);
  const r = await fetch(u);
  if (!r.ok) throw new Error(`Maps service error (${r.status})`);
  const j = await r.json();
  if (cache.size > 200) cache.clear();
  cache.set(key, j);
  return j;
}

export async function searchPlaces({ data }: { data: { q: string; lat?: number | undefined; lng?: number | undefined } }): Promise<Place[]> {
  const q = data.q.trim().slice(0, 200);
  if (q.length < 2) return [];
  const params: Record<string, string> = { q, limit: "6", types: "poi,address,place,street,neighborhood,postcode" };
  if (data.lat != null && data.lng != null) params["proximity"] = `${data.lng.toFixed(3)},${data.lat.toFixed(3)}`;
  else params["proximity"] = "ip";
  const j = await mapbox("/search/searchbox/v1/forward", params);
  return (j.features as { geometry: { coordinates: [number, number] }; properties: { name: string; full_address?: string; place_formatted?: string } }[]).map((f) => ({
    name: f.properties.name,
    detail: (f.properties.full_address ?? f.properties.place_formatted ?? "").replace(new RegExp(`^${f.properties.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")},\\s*`), ""),
    lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1],
  }));
}

const PROFILES = { car: "driving-traffic", foot: "walking", bike: "cycling" } as const;

export async function getRoute({ data }: { data: { mode: "car" | "foot" | "bike"; from: [number, number]; to: [number, number] } }): Promise<RouteResult> {
  const pts = `${data.from[0]},${data.from[1]};${data.to[0]},${data.to[1]}`;
  const j = await mapbox(`/directions/v5/mapbox/${PROFILES[data.mode]}/${pts}`, { overview: "full", geometries: "geojson", steps: "true" });
  const route = j.routes?.[0];
  if (j.code !== "Ok" || !route) throw new Error("No route found between those places");
  return {
    distance: route.distance, duration: route.duration, coords: route.geometry.coordinates,
    steps: (route.legs as { steps: { distance: number; maneuver: { instruction: string } }[] }[])
      .flatMap((l) => l.steps).map((s) => ({ text: s.maneuver.instruction, distance: s.distance })),
  };
}
