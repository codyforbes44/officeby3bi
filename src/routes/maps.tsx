import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpDown, Bike, Car, Footprints, Navigation, Share2, Star, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { MapView, type MapMarker } from "@/components/maps/MapView";
import { SearchBox } from "@/components/maps/SearchBox";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getRoute, searchPlaces, type Place, type RouteResult } from "@/lib/maps.functions";

const search = z.object({
  q: z.string().max(200).optional(),
  to: z.string().max(200).optional(),
  from: z.string().max(200).optional(),
  mode: z.enum(["car", "foot", "bike"]).optional(),
});

const TITLE = "3ʙɪ Maps — Search places and get directions";
const DESC = "Free, private maps from 3ʙɪ: search any address, get driving, walking and cycling directions, and share locations with customers.";

export const Route = createFileRoute("/maps")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESC },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESC },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MapsPage,
});

type Saved = { id: string; label: string; name: string; lat: number; lng: number };
const DEFAULT_CENTER: [number, number] = [-98.5, 39.5];

function fmtDist(m: number) { return m < 1000 ? `${Math.round(m)} m` : `${(m / 1609.34).toFixed(m < 16000 ? 1 : 0)} mi`; }
function fmtDur(s: number) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${Math.max(1, m)} min`; }

function MapsPage() {
  const sp = Route.useSearch();
  const navigate = useNavigate({ from: "/maps" });
  const find = useServerFn(searchPlaces);
  const route = useServerFn(getRoute);

  const [place, setPlace] = useState<Place | null>(null);
  const [dirOpen, setDirOpen] = useState(false);
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [mode, setMode] = useState<"car" | "foot" | "bike">(sp.mode ?? "car");
  const [res, setRes] = useState<RouteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [zoomed, setZoomed] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);

  // Deep links: ?q= opens a place, ?to= (and ?from=) open directions.
  useEffect(() => {
    (async () => {
      try {
        if (sp.to) {
          const [t] = await find({ data: { q: sp.to } });
          if (t) { setTo(t); setDirOpen(true); setCenter([t.lng, t.lat]); setZoomed(true); }
          if (sp.from) { const [f] = await find({ data: { q: sp.from } }); if (f) setFrom(f); }
        } else if (sp.q) {
          const [p] = await find({ data: { q: sp.q } });
          if (p) { setPlace(p); setCenter([p.lng, p.lat]); setZoomed(true); }
        }
      } catch { /* search errors show in the box */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setUserId(data.user.id);
      supabase.from("saved_places").select("id,label,name,lat,lng").order("created_at").then(({ data: rows }) => setSaved(rows ?? []));
    });
  }, []);

  useEffect(() => {
    if (!from || !to) { setRes(null); return; }
    setBusy(true);
    route({ data: { mode, from: [from.lng, from.lat], to: [to.lng, to.lat] } })
      .then(setRes)
      .catch((e) => { setRes(null); toast.error(e instanceof Error ? e.message : "No route"); })
      .finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, mode]);

  const markers: MapMarker[] = useMemo(() => dirOpen
    ? [from && { lng: from.lng, lat: from.lat, kind: "b" as const }, to && { lng: to.lng, lat: to.lat, kind: "a" as const }].filter(Boolean) as MapMarker[]
    : place ? [{ lng: place.lng, lat: place.lat }] : [], [dirOpen, from, to, place]);

  function pick(p: Place) { setPlace(p); setCenter([p.lng, p.lat]); setZoomed(true); navigate({ search: { q: p.name + (p.detail ? `, ${p.detail}` : "") }, replace: true }); }

  function myLocation() {
    if (!navigator.geolocation) { toast.error("Location isn't available on this device"); return; };
    navigator.geolocation.getCurrentPosition(
      (pos) => setFrom({ name: "My location", detail: "", lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast.error("Couldn't get your location — check location permission"),
    );
  }

  async function share() {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title: "3ʙɪ Maps", url }); else { await navigator.clipboard.writeText(url); toast.success("Link copied"); } } catch { /* cancelled */ }
  }

  async function savePlace(p: Place) {
    if (!userId) { toast("Sign in to save places"); return; }
    const label = window.prompt("Label (e.g. Home, Work, customer name)", p.name)?.trim();
    if (label == null) return;
    const { data, error } = await supabase.from("saved_places").insert({ owner_id: userId, label, name: p.name + (p.detail ? `, ${p.detail}` : ""), lat: p.lat, lng: p.lng }).select("id,label,name,lat,lng").single();
    if (error) { toast.error(error.message); return; }
    setSaved((s) => [...s, data]); toast.success("Saved");
  }

  async function removeSaved(id: string) {
    await supabase.from("saved_places").delete().eq("id", id);
    setSaved((s) => s.filter((x) => x.id !== id));
  }

  const asPlace = (s: Saved): Place => ({ name: s.label || s.name, detail: s.label ? s.name : "", lat: s.lat, lng: s.lng });

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0"><MapView center={center} zoom={zoomed ? 14 : 3} markers={markers} route={dirOpen ? res?.coords ?? null : null} locate className="h-full w-full" /></div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-3 md:inset-y-0 md:right-auto md:w-96 md:p-4">
        <div className="pointer-events-auto flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background/95 shadow-xl backdrop-blur md:max-h-full">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <Link to="/" className="font-display text-lg font-bold text-primary">3ʙɪ <span className="text-sm font-semibold text-foreground">Maps</span></Link>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" aria-label="Share link" onClick={share}><Share2 className="h-4 w-4" /></Button>
              <Button variant={dirOpen ? "secondary" : "ghost"} size="sm" className="gap-1.5" onClick={() => { setDirOpen((v) => !v); if (!dirOpen && place && !to) setTo(place); }}>
                <Navigation className="h-4 w-4" /> Directions
              </Button>
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto p-3">
            {!dirOpen ? (
              <>
                <SearchBox label="Search places" value={place ? place.name : sp.q} onPick={pick} near={zoomed ? { lng: center[0], lat: center[1] } : undefined} />
                {place && (
                  <div className="rounded-xl border border-border bg-card p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="font-semibold">{place.name}</p>{place.detail && <p className="text-sm text-muted-foreground">{place.detail}</p>}</div>
                      <button aria-label="Close" onClick={() => setPlace(null)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" className="gap-1.5" onClick={() => { setTo(place); setDirOpen(true); }}><Navigation className="h-4 w-4" /> Directions</Button>
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => savePlace(place)}><Star className="h-4 w-4" /> Save</Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex gap-2">
                  <div className="min-w-0 flex-1 space-y-2">
                    <SearchBox label="Starting point" placeholder="Starting point" value={from?.name} onPick={setFrom} />
                    <SearchBox label="Destination" placeholder="Destination" value={to?.name} onPick={setTo} />
                  </div>
                  <Button variant="ghost" size="icon" className="self-center" aria-label="Swap start and destination" onClick={() => { setFrom(to); setTo(from); }}><ArrowUpDown className="h-4 w-4" /></Button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div role="radiogroup" aria-label="Travel mode" className="flex rounded-lg bg-muted p-1">
                    {([["car", Car, "Drive"], ["foot", Footprints, "Walk"], ["bike", Bike, "Bike"]] as const).map(([k, Icon, l]) => (
                      <button key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
                        className={`flex min-h-9 items-center gap-1 rounded-md px-3 text-sm ${mode === k ? "bg-background font-semibold text-primary" : "text-muted-foreground"}`}>
                        <Icon className="h-4 w-4" aria-hidden /> {l}
                      </button>
                    ))}
                  </div>
                  <Button variant="link" size="sm" onClick={myLocation}>My location</Button>
                </div>
                {busy && <p className="text-sm text-muted-foreground">Finding the best route…</p>}
                {res && !busy && (
                  <div className="rounded-xl border border-border bg-card">
                    <div className="border-b border-border p-3"><span className="font-display text-xl font-semibold text-primary">{fmtDur(res.duration)}</span> <span className="text-sm text-muted-foreground">· {fmtDist(res.distance)}</span></div>
                    <ol className="max-h-72 divide-y divide-border overflow-y-auto text-sm md:max-h-none">
                      {res.steps.map((s, i) => <li key={i} className="flex justify-between gap-3 px-3 py-2"><span>{s.text}</span>{s.distance > 0 && <span className="shrink-0 text-muted-foreground">{fmtDist(s.distance)}</span>}</li>)}
                    </ol>
                  </div>
                )}
              </>
            )}

            {userId && saved.length > 0 && (
              <div>
                <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Saved places</h2>
                <ul className="mt-1">
                  {saved.map((s) => (
                    <li key={s.id} className="flex items-center gap-1">
                      <button className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left hover:bg-accent" onClick={() => (dirOpen ? setTo(asPlace(s)) : pick(asPlace(s)))}>
                        <span className="block truncate text-sm font-medium">{s.label || s.name}</span>
                        {s.label && <span className="block truncate text-xs text-muted-foreground">{s.name}</span>}
                      </button>
                      <Button variant="ghost" size="icon" aria-label={`Remove ${s.label || s.name}`} onClick={() => removeSaved(s.id)}><Trash2 className="h-4 w-4" /></Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!userId && <p className="px-1 text-xs text-muted-foreground"><Link to="/auth" className="text-primary">Sign in</Link> to save places.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
