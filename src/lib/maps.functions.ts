import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { guardMaps, mapboxServer } from "./maps.server";

export type Place = { name: string; detail: string; lat: number; lng: number };
export type RouteStep = { text: string; distance: number; duration: number; at: [number, number]; coords: [number, number][] };
export type RouteResult = { distance: number; duration: number; coords: [number, number][]; steps: RouteStep[] };

/** Signed-in only: each call spends the account's metered Mapbox search, so it is counted per user. */
export const searchPlacesFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    q: z.string().max(200),
    lat: z.number().finite().min(-90).max(90).optional(),
    lng: z.number().finite().min(-180).max(180).optional(),
  }).strict().parse(d))
  .handler(async ({ data, context }): Promise<Place[]> => {
    const q = data.q.trim();
    if (q.length < 2) return [];
    await guardMaps(context.userId, "search");
    const params: Record<string, string> = { q, limit: "6", types: "poi,address,place,street,neighborhood,postcode" };
    if (data.lat != null && data.lng != null) params["proximity"] = `${data.lng.toFixed(3)},${data.lat.toFixed(3)}`;
    const j = await mapboxServer("/search/searchbox/v1/forward", params);
    return (j.features as { geometry: { coordinates: [number, number] }; properties: { name: string; full_address?: string; place_formatted?: string } }[]).map((f) => ({
      name: f.properties.name,
      detail: f.properties.full_address && !f.properties.full_address.startsWith(f.properties.name) ? f.properties.full_address : (f.properties.place_formatted ?? ""),
      lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1],
    }));
  });

const PROFILES = { car: "driving-traffic", foot: "walking", bike: "cycling" } as const;
const pt = z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]);

/** Signed-in only: each call spends the account's metered Mapbox directions, so it is counted per user. */
export const getRouteFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ mode: z.enum(["car", "foot", "bike"]), from: pt, to: pt }).strict().parse(d))
  .handler(async ({ data, context }): Promise<RouteResult> => {
    await guardMaps(context.userId, "route");
    const pts = `${data.from[0]},${data.from[1]};${data.to[0]},${data.to[1]}`;
    const j = await mapboxServer(`/directions/v5/mapbox/${PROFILES[data.mode]}/${pts}`, { overview: "full", geometries: "geojson", steps: "true" });
    const route = j.routes?.[0];
    if (j.code !== "Ok" || !route) throw new Error("No route found between those places");
    return {
      distance: route.distance, duration: route.duration, coords: route.geometry.coordinates,
      steps: (route.legs as { steps: { distance: number; duration: number; geometry: { coordinates: [number, number][] }; maneuver: { instruction: string; location: [number, number] } }[] }[])
        .flatMap((l) => l.steps).map((s) => ({ text: s.maneuver.instruction, distance: s.distance, duration: s.duration, at: s.maneuver.location, coords: s.geometry.coordinates })),
    };
  });
