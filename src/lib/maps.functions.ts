import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type Place = { name: string; detail: string; lat: number; lng: number };
export type RouteStep = { text: string; distance: number };
export type RouteResult = { distance: number; duration: number; coords: [number, number][]; steps: RouteStep[] };

const GATEWAY = "https://connector-gateway.lovable.dev/mapbox";
async function mapbox(path: string, params: Record<string, string>) {
  const lk = process.env["LOVABLE_API_KEY"], mk = process.env["MAPBOX_API_KEY"];
  if (!lk || !mk) throw new Error("Maps isn't configured yet");
  const u = new URL(GATEWAY + path);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  return cached(u.toString(), async () => {
    const r = await fetch(u, { headers: { Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": mk } });
    if (!r.ok) { console.error(`Mapbox ${path} failed [${r.status}]: ${await r.text()}`); throw new Error(`Maps service error (${r.status})`); }
    return r.json() as Promise<any>;
  });
}
const cache = new Map<string, { at: number; v: unknown }>();
function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return Promise.resolve(hit.v as T);
  return fn().then((v) => { if (cache.size > 500) cache.clear(); cache.set(key, { at: Date.now(), v }); return v; });
}

/** Address / place search via Mapbox Geocoding. */
export const searchPlaces = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().trim().min(2).max(200), lat: z.number().optional(), lng: z.number().optional() }).parse(d))
  .handler(async ({ data }) => {
    const params: Record<string, string> = { limit: "6", autocomplete: "true" };
    if (data.lat != null && data.lng != null) params["proximity"] = `${data.lng.toFixed(3)},${data.lat.toFixed(3)}`;
    const j = await mapbox(`/geocoding/v5/mapbox.places/${encodeURIComponent(data.q)}.json`, params);
    return (j.features as { center: [number, number]; text: string; place_name: string; address?: string }[]).map((f): Place => {
      const name = f.address ? `${f.address} ${f.text}` : f.text;
      const detail = f.place_name.split(", ").slice(1).join(", ");
      return { name, detail, lng: f.center[0], lat: f.center[1] };
    });
  });

const PROFILES = { car: "driving-traffic", foot: "walking", bike: "cycling" } as const;

/** Directions via Mapbox Directions (live traffic for driving). */
export const getRoute = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({
    mode: z.enum(["car", "foot", "bike"]),
    from: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
    to: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
  }).parse(d))
  .handler(async ({ data }): Promise<RouteResult> => {
    const pts = `${data.from[0]},${data.from[1]};${data.to[0]},${data.to[1]}`;
    const j = await mapbox(`/directions/v5/mapbox/${PROFILES[data.mode]}/${pts}`, { overview: "full", geometries: "geojson", steps: "true" });
    const route = j.routes?.[0];
    if (j.code !== "Ok" || !route) throw new Error("No route found between those places");
    return {
      distance: route.distance, duration: route.duration, coords: route.geometry.coordinates,
      steps: (route.legs as { steps: { distance: number; maneuver: { instruction: string } }[] }[])
        .flatMap((l) => l.steps).map((s) => ({ text: s.maneuver.instruction, distance: s.distance })),
    };
  });
