import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { searchPlaces, type Place } from "@/lib/maps.functions";
import { MapView } from "./MapView";

/** Small map for an address (booking pages). Renders nothing if the address can't be found. */
export function MiniMap({ address }: { address: string }) {
  const find = useServerFn(searchPlaces);
  const [p, setP] = useState<Place | null>(null);
  useEffect(() => { find({ data: { q: address } }).then((r) => setP(r[0] ?? null)).catch(() => setP(null)); }, [address, find]);
  if (!p) return null;
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border">
      <MapView center={[p.lng, p.lat]} zoom={14} markers={[{ lng: p.lng, lat: p.lat }]} interactive={false} className="h-40 w-full" />
      <Link to="/maps" search={{ to: address }} className="flex min-h-11 items-center justify-center gap-2 bg-card text-sm font-medium text-primary hover:bg-accent">
        <Navigation className="h-4 w-4" aria-hidden /> Get directions
      </Link>
    </div>
  );
}
