import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type Place = { name: string; detail: string; lat: number; lng: number };
export type RouteStep = { text: string; distance: number };
export type RouteResult = { distance: number; duration: number; coords: [number, number][]; steps: RouteStep[] };

const UA = "3bi-maps/1.0 (+https://3bi.io)";
const cache = new Map<string, { at: number; v: unknown }>();
function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return Promise.resolve(hit.v as T);
  return fn().then((v) => { if (cache.size > 500) cache.clear(); cache.set(key, { at: Date.now(), v }); return v; });
}

/** Address / place search via Photon (OpenStreetMap data). */
export const searchPlaces = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().trim().min(2).max(200), lat: z.number().optional(), lng: z.number().optional() }).parse(d))
  .handler(async ({ data }) => {
    const u = new URL("https://photon.komoot.io/api");
    u.searchParams.set("q", data.q);
    u.searchParams.set("limit", "6");
    if (data.lat != null && data.lng != null) { u.searchParams.set("lat", data.lat.toFixed(3)); u.searchParams.set("lon", data.lng.toFixed(3)); }
    return cached(u.toString(), async () => {
      const r = await fetch(u, { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error(`Search is unavailable right now (${r.status})`);
      const j = (await r.json()) as { features: { geometry: { coordinates: [number, number] }; properties: Record<string, string> }[] };
      return j.features.map((f): Place => {
        const p = f.properties;
        const street = [p["housenumber"], p["street"]].filter(Boolean).join(" ");
        const name = p["name"] || street || p["city"] || "Place";
        const detail = [p["name"] ? street : "", p["city"], p["state"], p["country"]].filter((x) => x && x !== name).join(", ");
        return { name, detail, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
      });
    });
  });

const PROFILES = { car: "routed-car", foot: "routed-foot", bike: "routed-bike" } as const;

function stepText(s: { name: string; maneuver: { type: string; modifier?: string } }) {
  const m = s.maneuver; const on = s.name ? ` onto ${s.name}` : "";
  if (m.type === "depart") return `Head out${s.name ? ` on ${s.name}` : ""}`;
  if (m.type === "arrive") return "Arrive at destination";
  if (m.type === "roundabout" || m.type === "rotary") return `Take the roundabout${on}`;
  const dir = m.modifier ? m.modifier.replace("straight", "straight ahead") : "";
  if (m.type === "continue" || m.type === "new name") return `Continue${dir && dir !== "straight ahead" ? ` ${dir}` : ""}${on}`;
  return `${m.type === "turn" || m.type === "end of road" || m.type === "fork" ? "Turn" : m.type.replace(/^\w/, (c) => c.toUpperCase())} ${dir}${on}`.replace(/\s+/g, " ").trim();
}

/** Directions via the FOSSGIS OSRM servers. */
export const getRoute = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({
    mode: z.enum(["car", "foot", "bike"]),
    from: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
    to: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
  }).parse(d))
  .handler(async ({ data }) => {
    const pts = `${data.from[0]},${data.from[1]};${data.to[0]},${data.to[1]}`;
    const u = `https://routing.openstreetmap.de/${PROFILES[data.mode]}/route/v1/driving/${pts}?overview=full&geometries=geojson&steps=true`;
    return cached(u, async (): Promise<RouteResult> => {
      const r = await fetch(u, { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error(`Directions are unavailable right now (${r.status})`);
      const j = (await r.json()) as { code: string; routes: { distance: number; duration: number; geometry: { coordinates: [number, number][] }; legs: { steps: { name: string; distance: number; maneuver: { type: string; modifier?: string } }[] }[] }[] };
      const route = j.routes?.[0];
      if (j.code !== "Ok" || !route) throw new Error("No route found between those places");
      return {
        distance: route.distance, duration: route.duration, coords: route.geometry.coordinates,
        steps: route.legs.flatMap((l) => l.steps).map((s) => ({ text: stepText(s), distance: s.distance })),
      };
    });
  });
