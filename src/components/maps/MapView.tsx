import { useEffect, useRef } from "react";
import type { Map as MLMap, Marker } from "mapbox-gl";

/** Hosted Mapbox tiles (paid, scales with traffic). */
export const MAP_STYLE = "mapbox://styles/mapbox/dark-v11";

export type MapMarker = { lng: number; lat: number; kind?: "a" | "b" | "pin" | "me" };

const LIME = "#b8f03c"; // Mapbox paint needs a plain color; matches the lime brand

/**
 * Mapbox map loaded only in the browser (dynamic import inside an effect),
 * so the map library never runs during server rendering.
 */
export function MapView({
  center, zoom = 12, markers = [], route, highlight, onClick, interactive = true, className, locate,
  padding, follow, label = "Map",
}: {
  center: [number, number]; zoom?: number; markers?: MapMarker[]; route?: [number, number][] | null;
  highlight?: [number, number][] | null; onClick?: (lng: number, lat: number) => void; interactive?: boolean;
  className?: string; locate?: boolean; padding?: { top: number; bottom: number; left: number; right: number };
  follow?: [number, number] | null; label?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const lib = useRef<typeof import("mapbox-gl").default | null>(null);
  const pins = useRef<Marker[]>([]);
  const clickRef = useRef(onClick);
  clickRef.current = onClick;
  const padRef = useRef(padding);
  padRef.current = padding;
  const ready = useRef<Promise<void> | null>(null);
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    let dead = false;
    ready.current = (async () => {
      const [mod] = await Promise.all([import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")]);
      if (dead || !el.current) return;
      const ml = mod.default;
      ml.accessToken = (await import("@/lib/maps-client")).MAPBOX_PUBLIC_TOKEN;
      lib.current = ml;
      const m = new ml.Map({ container: el.current, style: MAP_STYLE, center, zoom, interactive, attributionControl: true, cooperativeGestures: false });
      map.current = m;
      if (interactive) {
        m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
        if (locate) m.addControl(new ml.GeolocateControl({ trackUserLocation: false }), "top-right");
      }
      m.on("click", (e) => clickRef.current?.(e.lngLat.lng, e.lngLat.lat));
      await new Promise<void>((r) => (m.loaded() ? r() : m.once("load", () => r())));
      const empty = { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: [] as [number, number][] } };
      m.addSource("route", { type: "geojson", data: empty });
      m.addSource("hl", { type: "geojson", data: empty });
      m.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0b0f0a", "line-width": 10, "line-opacity": 0.6 } });
      m.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": LIME, "line-width": 6, "line-opacity": 0.9 } });
      m.addLayer({ id: "hl", type: "line", source: "hl", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 8, "line-opacity": 0.95 } });
    })();
    return () => { dead = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Markers + fly to center
  useEffect(() => {
    void ready.current?.then(() => {
      const m = map.current, ml = lib.current;
      if (!m || !ml) return;
      pins.current.forEach((p) => p.remove());
      pins.current = markers.map((k) => {
        const dot = document.createElement("div");
        dot.className = k.kind === "b" ? "map-pin map-pin-b" : k.kind === "me" ? "map-pin map-pin-me" : "map-pin";
        return new ml.Marker({ element: dot }).setLngLat([k.lng, k.lat]).addTo(m);
      });
      if (!route?.length && !follow) {
        const opts = { center, zoom: markers.length ? Math.max(m.getZoom(), 14) : m.getZoom(), padding: padRef.current ?? 0, essential: true };
        if (reduce) m.jumpTo(opts); else m.flyTo(opts);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(markers), center[0], center[1]]);

  // Route line
  useEffect(() => {
    void ready.current?.then(() => {
      const m = map.current, ml = lib.current;
      if (!m || !ml) return;
      const src = m.getSource("route") as import("mapbox-gl").GeoJSONSource | undefined;
      src?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route ?? [] } });
      if (route?.length && !follow) {
        const b = new ml.LngLatBounds(route[0], route[0]);
        route.forEach((c) => b.extend(c));
        m.fitBounds(b, { padding: padRef.current ?? 60, maxZoom: 16, duration: reduce ? 0 : 800 });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // Highlighted step
  useEffect(() => {
    void ready.current?.then(() => {
      const m = map.current, ml = lib.current;
      if (!m || !ml) return;
      const src = m.getSource("hl") as import("mapbox-gl").GeoJSONSource | undefined;
      src?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: highlight ?? [] } });
      if (highlight && highlight.length > 1 && !follow) {
        const b = new ml.LngLatBounds(highlight[0], highlight[0]);
        highlight.forEach((c) => b.extend(c));
        m.fitBounds(b, { padding: padRef.current ?? 60, maxZoom: 17, duration: reduce ? 0 : 500 });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight]);

  // Follow mode (turn-by-turn)
  useEffect(() => {
    if (!follow) return;
    void ready.current?.then(() => {
      map.current?.easeTo({ center: follow, zoom: 17, padding: padRef.current ?? 0, duration: reduce ? 0 : 600 });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follow?.[0], follow?.[1]]);

  return <div ref={el} className={className} role="region" aria-label={label} />;
}
