import { Link } from "@tanstack/react-router";
import { ExternalLink, Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { bookingPlaceFn } from "@/lib/booking.functions";
import { nativeMapsName, nativeMapsUrl } from "@/lib/maps-format";
import { MapView } from "./MapView";

/** Small map for an address (booking pages). Keeps an external directions link if the lookup fails. */
export function MiniMap({ address, page, type }: { address: string; page: string; type: string }) {
  const [p, setP] = useState<{ lat: number; lng: number } | null>(null);
  const [native, setNative] = useState({ url: "", name: "Google Maps" });
  useEffect(() => {
    let active = true; setP(null);
    bookingPlaceFn({ data: { page, type } }).then((r) => { if (active) setP(r); }).catch(() => { if (active) setP(null); });
    return () => { active = false; };
  }, [page, type, address]);
  useEffect(() => { if (p) setNative({ url: nativeMapsUrl(p.lat, p.lng, address), name: nativeMapsName() }); }, [p, address]);
  if (!p) return <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary">Open in Google Maps <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>;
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
