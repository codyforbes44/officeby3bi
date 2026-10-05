import { Link } from "@tanstack/react-router";
import { ExternalLink, Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { searchPlaces, type Place } from "@/lib/maps-client";
import { nativeMapsName, nativeMapsUrl } from "@/lib/maps-format";
import { MapView } from "./MapView";

/** Small map for an address (booking pages). Renders nothing if the address can't be found. */
export function MiniMap({ address }: { address: string }) {
  const [p, setP] = useState<Place | null>(null);
  const [native, setNative] = useState({ url: "", name: "Google Maps" });
  useEffect(() => { searchPlaces({ data: { q: address } }).then((r) => setP(r[0] ?? null)).catch(() => setP(null)); }, [address]);
  useEffect(() => { if (p) setNative({ url: nativeMapsUrl(p.lat, p.lng, address), name: nativeMapsName() }); }, [p, address]);
  if (!p) return null;
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border">
      <Link to="/maps" search={{ to: address }} aria-label={`Open directions to ${address}`} className="block">
        <MapView center={[p.lng, p.lat]} zoom={14} markers={[{ lng: p.lng, lat: p.lat }]} interactive={false} label={`Map of ${address}`} className="pointer-events-none h-40 w-full" />
      </Link>
      <div className="grid grid-cols-2 divide-x divide-border border-t border-border bg-card">
        <Link to="/maps" search={{ to: address }} className="flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-primary hover:bg-accent">
          <Navigation className="h-4 w-4" aria-hidden /> Directions
        </Link>
        <a href={native.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-1.5 text-sm font-medium hover:bg-accent">
          {native.name} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </div>
    </div>
  );
}
