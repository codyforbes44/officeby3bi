import { ArrowUpDown, Bike, Car, ExternalLink, Footprints, LocateFixed, Navigation, RotateCw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Place, RouteResult } from "@/lib/maps-client";
import { arrivalTime, fmtDist, fmtDur, nativeMapsName, nativeMapsUrl } from "@/lib/maps-format";
import { SearchBox, type Suggestion } from "./SearchBox";

export type Mode = "car" | "foot" | "bike";
const MODES = [["car", Car, "Drive"], ["foot", Footprints, "Walk"], ["bike", Bike, "Bike"]] as const;

/** Pinned part of the directions panel: inputs, modes, summary. */
export function DirectionsHeader({ from, to, setFrom, setTo, mode, setMode, res, busy, error, onRetry, onMyLocation, onStart, onShare, suggestions, onFocusInput }: {
  from: Place | null; to: Place | null; setFrom: (p: Place | null) => void; setTo: (p: Place | null) => void;
  mode: Mode; setMode: (m: Mode) => void; res: RouteResult | null; busy: boolean; error: string; onRetry: () => void;
  onMyLocation: () => void; onStart: () => void; onShare: () => void; suggestions: Suggestion[]; onFocusInput: () => void;
}) {
  return (
    <div className="space-y-3 px-3 pb-3">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <SearchBox label="Starting point" placeholder="Choose starting point" value={from?.name} onPick={setFrom} onClear={() => setFrom(null)} suggestions={suggestions} onFocus={onFocusInput} />
          <SearchBox label="Destination" placeholder="Choose destination" value={to?.name} onPick={setTo} onClear={() => setTo(null)} suggestions={suggestions} onFocus={onFocusInput} />
        </div>
        <Button variant="ghost" size="icon" className="h-11 w-11 self-center" aria-label="Swap start and destination" onClick={() => { const f = from; setFrom(to); setTo(f); }}><ArrowUpDown className="h-4 w-4" /></Button>
      </div>
      <div className="flex items-center gap-2">
        <div role="radiogroup" aria-label="Travel mode" className="grid flex-1 grid-cols-3 rounded-xl bg-muted p-1">
          {MODES.map(([k, Icon, l]) => (
            <button key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${mode === k ? "bg-background font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>
              <Icon className="h-4 w-4" aria-hidden /> {l}
            </button>
          ))}
        </div>
        <Button variant="outline" size="icon" className="h-11 w-11 shrink-0" aria-label="Start from my location" onClick={onMyLocation}><LocateFixed className="h-4 w-4" /></Button>
      </div>

      <div aria-live="polite" className="min-h-0">
        {busy && <p className="rounded-xl bg-card px-3 py-3 text-sm text-muted-foreground">Finding the best route…</p>}
        {!busy && error && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
            <span>{error}</span>
            <Button size="sm" variant="ghost" className="min-h-9 gap-1.5" onClick={onRetry}><RotateCw className="h-3.5 w-3.5" aria-hidden /> Try again</Button>
          </div>
        )}
        {!busy && !error && !res && (!from || !to) && (
          <p className="px-1 text-sm text-muted-foreground">{!to ? "Where to?" : "Choose a starting point, or tap the location button."}</p>
        )}
        {res && !busy && (
          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="flex items-baseline justify-between gap-2">
              <p><span className="font-display text-2xl font-semibold text-primary">{fmtDur(res.duration)}</span> <span className="text-sm text-muted-foreground">· {fmtDist(res.distance)}</span></p>
              <p className="shrink-0 text-xs text-muted-foreground">Arrive {arrivalTime(res.duration)}</p>
            </div>
            {mode === "car" && <p className="mt-0.5 text-xs text-muted-foreground">Includes live traffic</p>}
            <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
              <Button className="h-11 gap-2" onClick={onStart}><Navigation className="h-4 w-4" aria-hidden /> Start</Button>
              <Button variant="outline" className="h-11 w-11 p-0" aria-label="Share route" onClick={onShare}><Share2 className="h-4 w-4" /></Button>
              {to && <Button asChild variant="outline" className="h-11 w-11 p-0"><a href={nativeMapsUrl(to.lat, to.lng, to.name)} target="_blank" rel="noreferrer" aria-label={`Open in ${nativeMapsName()}`}><ExternalLink className="h-4 w-4" /></a></Button>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Scrolling list of turn steps. */
export function StepList({ res, active, onHover }: { res: RouteResult; active: number | null; onHover: (i: number | null) => void }) {
  return (
    <ol aria-label="Turn-by-turn directions" className="mx-3 mb-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card text-sm" onMouseLeave={() => onHover(null)}>
      {res.steps.map((s, i) => (
        <li key={i}>
          <button type="button" onMouseEnter={() => onHover(i)} onFocus={() => onHover(i)} onClick={() => onHover(active === i ? null : i)}
            className={`flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${active === i ? "bg-accent" : ""}`}>
            <span className="min-w-0">{s.text}</span>
            {s.distance > 0 && <span className="shrink-0 tabular-nums text-muted-foreground">{fmtDist(s.distance)}</span>}
          </button>
        </li>
      ))}
    </ol>
  );
}
