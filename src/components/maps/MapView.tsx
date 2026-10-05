import { useEffect, useRef } from "react";
import type { Map as MLMap, Marker } from "mapbox-gl";

/** Hosted Mapbox tiles (paid, scales with traffic). */
export const MAP_STYLE = "mapbox://styles/mapbox/dark-v11";

export type MapMarker = { lng: number; lat: number; kind?: "a" | "b" | "pin" };

/**
 * MapLibre map loaded only in the browser (dynamic import inside an effect),
 * so the map library never runs during server rendering.
 */
export function MapView({
  center, zoom = 12, markers = [], route, onClick, interactive = true, className, locate,
}: {
  center: [number, number]; zoom?: number; markers?: MapMarker[]; route?: [number, number][] | null;
  onClick?: (lng: number, lat: number) => void; interactive?: boolean; className?: string; locate?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const lib = useRef<typeof import("mapbox-gl").default | null>(null);
  const pins = useRef<Marker[]>([]);
  const clickRef = useRef(onClick);
  clickRef.current = onClick;
  const ready = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let dead = false;
    ready.current = (async () => {
      const [mod] = await Promise.all([import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")]);
      if (dead || !el.current) return;
      const ml = mod.default;
      ml.accessToken = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string;
      lib.current = ml;
      const m = new ml.Map({ container: el.current, style: MAP_STYLE, center, zoom, interactive, attributionControl: true });
      map.current = m;
      if (interactive) {
        m.addControl(new ml.NavigationControl({ showCompass: false }), "bottom-right");
        if (locate) m.addControl(new ml.GeolocateControl({ trackUserLocation: false }), "bottom-right");
      }
      m.on("click", (e) => clickRef.current?.(e.lngLat.lng, e.lngLat.lat));
      await new Promise<void>((r) => (m.loaded() ? r() : m.once("load", () => r())));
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
        dot.className = k.kind === "b" ? "map-pin map-pin-b" : "map-pin";
        return new ml.Marker({ element: dot }).setLngLat([k.lng, k.lat]).addTo(m);
      });
      if (!route?.length) m.flyTo({ center, zoom: markers.length ? Math.max(m.getZoom(), 14) : m.getZoom(), essential: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(markers), center[0], center[1]]);

  // Route line
  useEffect(() => {
    void ready.current?.then(() => {
      const m = map.current, ml = lib.current;
      if (!m || !ml) return;
      const data = { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: route ?? [] } };
      const src = m.getSource("route") as import("mapbox-gl").GeoJSONSource | undefined;
      if (src) src.setData(data);
      else {
        m.addSource("route", { type: "geojson", data });
        const color = "#b8f03c"; // Mapbox paint needs a plain color; matches the lime brand
        m.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": 6, "line-opacity": 0.9 } });
      }
      if (route?.length) {
        const b = new ml.LngLatBounds(route[0], route[0]);
        route.forEach((c) => b.extend(c));
        m.fitBounds(b, { padding: 60, maxZoom: 16 });
      }
    });
  }, [route]);

  return <div ref={el} className={className} role="region" aria-label="Map" />;
}
