import { ExternalLink, Navigation, Share2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Place } from "@/lib/maps-client";
import { nativeMapsName, nativeMapsUrl } from "@/lib/maps-format";

export function PlacePanel({ place, onClose, onDirections, onSave, onShare }: {
  place: Place; onClose: () => void; onDirections: () => void; onSave: () => void; onShare: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold leading-tight">{place.name}</h2>
          {place.detail && <p className="mt-0.5 text-sm text-muted-foreground">{place.detail}</p>}
        </div>
        <button aria-label="Close place" onClick={onClose} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><X className="h-5 w-5" /></button>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
        <Button className="h-11 gap-2" onClick={onDirections}><Navigation className="h-4 w-4" aria-hidden /> Directions</Button>
        <Button variant="outline" className="h-11 w-11 p-0" aria-label="Save place" onClick={onSave}><Star className="h-4 w-4" /></Button>
        <Button variant="outline" className="h-11 w-11 p-0" aria-label="Share place" onClick={onShare}><Share2 className="h-4 w-4" /></Button>
      </div>
      <a href={nativeMapsUrl(place.lat, place.lng, place.name)} target="_blank" rel="noreferrer"
        className="mt-3 flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Open in {nativeMapsName()} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
      </a>
    </div>
  );
}
