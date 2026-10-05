/**
 * Map search + directions. Calls run on our server with the Mapbox secret token,
 * so heavy traffic never uses the public key. Same call shape: fn({ data }).
 */
import { getRouteFn, searchPlacesFn, type Place, type RouteResult } from "./maps.functions";
export type { Place, RouteResult, RouteStep } from "./maps.functions";

/** Public map-tile key, locked in Mapbox to 3bi.io addresses and the preview. */
export const MAPBOX_PUBLIC_TOKEN =
  "pk.eyJ1IjoiY29keWZvcmJlcyIsImEiOiJjbXV1cno5a3oxb2dxMzJxcjQ2ZXBhemVjIn0.L2Kr9Cmiik9599KQ40w8yg";

const cache = new Map<string, Promise<unknown>>();
function memo<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) {
    if (cache.size > 200) cache.clear();
    const p = fn().catch((e) => { cache.delete(key); throw e; });
    cache.set(key, p);
  }
  return cache.get(key) as Promise<T>;
}

export function searchPlaces({ data }: { data: { q: string; lat?: number | undefined; lng?: number | undefined } }): Promise<Place[]> {
  const d = { q: data.q.trim().slice(0, 200), ...(data.lat != null && data.lng != null ? { lat: data.lat, lng: data.lng } : {}) };
  if (d.q.length < 2) return Promise.resolve([]);
  return memo("s:" + JSON.stringify(d), () => searchPlacesFn({ data: d }));
}

export function getRoute({ data }: { data: { mode: "car" | "foot" | "bike"; from: [number, number]; to: [number, number] } }): Promise<RouteResult> {
  return memo("r:" + JSON.stringify(data), () => getRouteFn({ data }));
}
