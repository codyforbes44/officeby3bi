import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Navigation, Share2, Trash2, WifiOff, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { BottomSheet, type Snap } from "@/components/maps/BottomSheet";
import { DirectionsHeader, StepList, type Mode } from "@/components/maps/DirectionsPanel";
import { MapView, type MapMarker } from "@/components/maps/MapView";
import { PlacePanel } from "@/components/maps/PlacePanel";
import { SavePlaceSheet } from "@/components/maps/SavePlaceSheet";
import { SearchBox, type Suggestion } from "@/components/maps/SearchBox";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getRoute, searchPlaces, type Place, type RouteResult } from "@/lib/maps-client";
import { clearRecent, fmtDist, haversine, pushRecent, readRecent } from "@/lib/maps-format";
import { BRAND } from "@/lib/brand";

const search = z.object({
  q: z.string().max(200).optional(),
  to: z.string().max(200).optional(),
  from: z.string().max(200).optional(),
  mode: z.enum(["car", "foot", "bike"]).optional(),
});

const DESC = "Search any business or address and get live-traffic driving, walking and cycling directions. Powered by Mapbox, from the 3ʙɪ Suite.";

export const Route = createFileRoute("/maps")({
  staticData: { sitemap: true },
  validateSearch: search,
  head: ({ match }) => {
    const s = match.search as z.infer<typeof search>;
    const title = s.to ? `Directions to ${s.to.split(",")[0]} — 3ʙɪ Maps` : s.q ? `${s.q.split(",")[0]} — 3ʙɪ Maps` : "3ʙɪ Maps — Search places and get live-traffic directions";
    const desc = s.to ? `Live-traffic directions to ${s.to}.` : s.q ? `See ${s.q} on the map and get directions.` : DESC;
    return {
      meta: [
        { title }, { name: "description", content: desc },
        { property: "og:title", content: title }, { property: "og:description", content: desc },
        { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
        { property: "og:url", content: `${BRAND.website}/maps` },
      ],
      links: [{ rel: "canonical", href: `${BRAND.website}/maps` }],
    };
  },
  component: MapsPage,
});

type Saved = { id: string; label: string; name: string; lat: number; lng: number };
const DEFAULT_CENTER: [number, number] = [-98.5, 39.5];
const label = (p: Place) => p.name + (p.detail ? `, ${p.detail}` : "");

function useIsDesktop() {
  const [d, setD] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 768px)");
    const f = () => setD(m.matches); f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return d;
}

function MapsPage() {
  const sp = Route.useSearch();
  const navigate = useNavigate({ from: "/maps" });
  const desktop = useIsDesktop();

  const [place, setPlace] = useState<Place | null>(null);
  const [dirOpen, setDirOpen] = useState(!!sp.to);
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [mode, setMode] = useState<Mode>(sp.mode ?? "car");
  const [res, setRes] = useState<RouteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [routeErr, setRouteErr] = useState("");
  const [retry, setRetry] = useState(0);
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [zoomed, setZoomed] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [recent, setRecent] = useState<Place[]>([]);
  const [snap, setSnap] = useState<Snap>("peek");
  const [hl, setHl] = useState<number | null>(null);
  const [saving, setSaving] = useState<Place | null>(null);
  const [offline, setOffline] = useState(false);
  const [nav, setNav] = useState(false);
  const [me, setMe] = useState<[number, number] | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => { setRecent(readRecent()); }, []);
  useEffect(() => {
    const f = () => setOffline(!navigator.onLine); f();
    window.addEventListener("online", f); window.addEventListener("offline", f);
    return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
  }, []);

  // Deep links: ?q= opens a place, ?to= (and ?from=) open directions.
  useEffect(() => {
    (async () => {
      try {
        if (sp.to) {
          const [t] = await searchPlaces({ data: { q: sp.to } });
          if (t) { setTo(t); setCenter([t.lng, t.lat]); setZoomed(true); setSnap("half"); }
          if (sp.from) { const [f] = await searchPlaces({ data: { q: sp.from } }); if (f) setFrom(f); }
        } else if (sp.q) {
          const [p] = await searchPlaces({ data: { q: sp.q } });
          if (p) { setPlace(p); setCenter([p.lng, p.lat]); setZoomed(true); setSnap("half"); }
        }
      } catch (e) { toast.error(e instanceof Error && e.message === "Sign in to keep searching" ? e.message : "Search isn't responding right now."); }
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
    setHl(null);
    if (!from || !to) { setRes(null); setRouteErr(""); return; }
    setBusy(true); setRouteErr("");
    getRoute({ data: { mode, from: [from.lng, from.lat], to: [to.lng, to.lat] } })
      .then((r) => { setRes(r); setAnnounce(`Route found: ${Math.round(r.duration / 60)} minutes, ${fmtDist(r.distance)}.`); })
      .catch((e) => { setRes(null); setRouteErr(e instanceof Error && e.message === "Sign in to keep searching" ? e.message : navigator.onLine ? "No route found between those places." : "You're offline."); })
      .finally(() => setBusy(false));
  }, [from, to, mode, retry]);

  // Keep the URL shareable
  useEffect(() => {
    if (!dirOpen || !to) return;
    navigate({ search: { to: label(to), ...(from && from.name !== "My location" ? { from: label(from) } : {}), mode }, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirOpen, to, from, mode]);

  // Turn-by-turn: follow the device location
  useEffect(() => {
    if (!nav || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (p) => setMe([p.coords.longitude, p.coords.latitude]),
      () => { toast.error("Turn on location to follow the route"); setNav(false); },
      { enableHighAccuracy: true, maximumAge: 2000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [nav]);

  const nextStep = useMemo(() => {
    if (!nav || !res) return null;
    if (!me) return { i: 0, dist: null as number | null };
    // Closest upcoming maneuver to the device.
    let best = Math.min(1, res.steps.length - 1), bestD = Infinity;
    res.steps.forEach((s, k) => { const d = haversine(me, s.at); if (k > 0 && d < bestD) { bestD = d; best = k; } });
    return { i: best, dist: Number.isFinite(bestD) ? bestD : null };
  }, [nav, res, me]);

  const markers: MapMarker[] = useMemo(() => {
    const list: MapMarker[] = dirOpen
      ? ([from && { lng: from.lng, lat: from.lat, kind: "b" }, to && { lng: to.lng, lat: to.lat, kind: "a" }].filter(Boolean) as MapMarker[])
      : place ? [{ lng: place.lng, lat: place.lat }] : [];
    if (me) list.push({ lng: me[0], lat: me[1], kind: "me" });
    return list;
  }, [dirOpen, from, to, place, me]);

  const suggestions: Suggestion[] = useMemo(() => [
    ...saved.map((s) => ({ name: s.label || s.name, detail: s.label ? s.name : "", lat: s.lat, lng: s.lng, kind: "saved" as const })),
    ...recent.map((r) => ({ ...r, kind: "recent" as const })),
  ].slice(0, 8), [saved, recent]);

  const remember = useCallback((p: Place) => { if (p.name !== "My location") { pushRecent(p); setRecent(readRecent()); } }, []);

  function pick(p: Place) {
    remember(p); setPlace(p); setCenter([p.lng, p.lat]); setZoomed(true); setSnap("half");
    navigate({ search: { q: label(p) }, replace: true });
  }
  const setFromR = (p: Place | null) => { if (p) remember(p); setFrom(p); };
  const setToR = (p: Place | null) => { if (p) remember(p); setTo(p); if (p) setSnap("half"); };

  function openDirections(dest?: Place | null) {
    setDirOpen(true); setSnap("half");
    if (dest) setTo(dest);
    if (!from) myLocation(true);
  }
  function closeDirections() {
    setDirOpen(false); setNav(false); setRes(null); setFrom(null); setTo(null); setSnap(place ? "half" : "peek");
    navigate({ search: place ? { q: label(place) } : {}, replace: true });
  }

  function myLocation(quiet = false) {
    if (!navigator.geolocation) { if (!quiet) toast.error("Location isn't available on this device"); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setFrom({ name: "My location", detail: "", lat: pos.coords.latitude, lng: pos.coords.longitude }); setMe([pos.coords.longitude, pos.coords.latitude]); },
      () => { if (!quiet) toast.error("Location is blocked. Allow it in your browser settings, or type a starting point."); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function share(title: string) {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast.success("Link copied"); } } catch { /* cancelled */ }
  }

  function startNav() {
    if (!res) return;
    if (from?.name !== "My location") toast("Following your location — directions update as you move.");
    setNav(true); setSnap("peek");
  }

  async function doSave(lbl: string) {
    const p = saving; setSaving(null);
    if (!p || !userId) return;
    const { data, error } = await supabase.from("saved_places").insert({ owner_id: userId, label: lbl, name: label(p), lat: p.lat, lng: p.lng }).select("id,label,name,lat,lng").single();
    if (error) { toast.error("Couldn't save that place. Try again."); return; }
    setSaved((s) => [...s, data]); toast.success(`Saved as ${lbl}`);
  }
  function askSave(p: Place) { if (!userId) { toast("Sign in to save places", { action: { label: "Sign in", onClick: () => navigate({ to: "/auth" }) } }); return; } setSaving(p); }

  async function removeSaved(id: string) {
    const prev = saved;
    setSaved((s) => s.filter((x) => x.id !== id));
    const { error } = await supabase.from("saved_places").delete().eq("id", id);
    if (error) { setSaved(prev); toast.error("Couldn't remove that place"); }
  }

  const asPlace = (s: Saved): Place => ({ name: s.label || s.name, detail: s.label ? s.name : "", lat: s.lat, lng: s.lng });

  // Leave room for the panel when fitting routes/places.
  const padding = desktop
    ? { top: 60, bottom: 60, left: 460, right: 60 }
    : { top: 70, bottom: (snap === "full" ? 200 : snap === "half" ? Math.round((typeof window !== "undefined" ? window.innerHeight : 800) * 0.5) : 168) + 30, left: 40, right: 40 };

  const step = nextStep && res ? res.steps[nextStep.i] : null;

  const header = (
    <div>
      <div className="flex items-center justify-between gap-2 px-3 pb-2 md:pt-3">
        {dirOpen ? (
          <Button variant="ghost" aria-label="Close directions" onClick={closeDirections} className="min-h-11 gap-1.5 px-0 pr-2 text-sm font-medium"><ArrowLeft className="h-4 w-4" aria-hidden /> Directions</Button>
        ) : (
          <Link to="/" className="flex min-h-11 items-center font-display text-lg font-bold text-primary">3ʙɪ <span className="ml-1 text-sm font-semibold text-foreground">Maps</span></Link>
        )}
        <div className="flex gap-1">
          {!dirOpen && <Button variant="secondary" className="h-10 gap-1.5" onClick={() => openDirections(place)}><Navigation className="h-4 w-4" aria-hidden /> Directions</Button>}
          {!dirOpen && <Button variant="ghost" size="icon" className="h-10 w-10" aria-label="Share map link" onClick={() => share("3ʙɪ Maps")}><Share2 className="h-4 w-4" /></Button>}
        </div>
      </div>
      {!dirOpen ? (
        <div className="px-3 pb-3">
          <SearchBox label="Search places" value={place ? place.name : sp.q} onPick={pick} onClear={() => { setPlace(null); navigate({ search: {}, replace: true }); }}
            near={zoomed ? { lng: center[0], lat: center[1] } : undefined} suggestions={suggestions} onFocus={() => !desktop && setSnap("full")} />
        </div>
      ) : (
        <DirectionsHeader from={from} to={to} setFrom={setFromR} setTo={setToR} mode={mode} setMode={setMode} res={res} busy={busy}
          error={routeErr} onRetry={() => setRetry((n) => n + 1)} onMyLocation={() => myLocation()} onStart={startNav}
          onShare={() => share(to ? `Directions to ${to.name}` : "Directions")} suggestions={suggestions} onFocusInput={() => !desktop && setSnap("full")} />
      )}
      {routeErr === "Sign in to keep searching" && <Link to="/auth" className="block px-3 pb-3 text-sm font-medium text-primary">Sign in to keep searching</Link>}
    </div>
  );

  return (
    <div className="public-electric relative h-dvh w-full overflow-hidden bg-background text-foreground">
      <h1 className="sr-only">3ʙɪ Maps — Search places and get directions</h1>
      <p className="sr-only" aria-live="polite">{announce}</p>
      <div className="absolute inset-0">
        <MapView center={center} zoom={zoomed ? 14 : 3} markers={markers} route={dirOpen ? res?.coords ?? null : null}
          highlight={hl != null && res ? res.steps[hl]?.coords ?? null : null} padding={padding} follow={nav ? me : null}
          locate label={place ? `Map showing ${place.name}` : to ? `Map with route to ${to.name}` : "Map"} className="h-full w-full" />
      </div>

      {offline && (
        <div role="status" className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-lg md:left-auto md:right-16">
          <WifiOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /> You're offline. Search and directions will be back when you reconnect.
        </div>
      )}

      {nav && step && (
        <div role="status" aria-live="assertive" className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 mx-auto max-w-lg rounded-2xl bg-primary p-4 text-primary-foreground shadow-2xl md:left-[28rem] md:right-16 md:mx-0">
          <div className="flex items-start gap-3">
            <Navigation className="mt-1 h-6 w-6 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              {nextStep?.dist != null && <p className="font-display text-2xl font-bold tabular-nums">{fmtDist(nextStep.dist)}</p>}
              <p className="text-lg font-semibold leading-snug">{step.text}</p>
              {!me && <p className="mt-1 text-sm opacity-80">Waiting for your location…</p>}
            </div>
            <button aria-label="Stop directions" onClick={() => setNav(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}

      <BottomSheet snap={snap} onSnap={setSnap} header={header} label={dirOpen ? "Directions" : "Search and places"}>
        <div className="space-y-3 pb-4">
          {!dirOpen && place && (
            <div className="px-3">
              <PlacePanel place={place} onClose={() => { setPlace(null); navigate({ search: {}, replace: true }); setSnap("peek"); }}
                onDirections={() => openDirections(place)} onSave={() => askSave(place)} onShare={() => share(place.name)} />
            </div>
          )}
          {dirOpen && res && !busy && <StepList res={res} active={hl} onHover={setHl} />}

          {!dirOpen && !place && (
            <>
              {userId && saved.length > 0 && (
                <section className="px-3">
                  <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Saved places</h2>
                  <ul className="mt-1">
                    {saved.map((s) => (
                      <li key={s.id} className="flex items-center gap-1">
                        <button className="min-h-12 min-w-0 flex-1 rounded-lg px-2 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => pick(asPlace(s))}>
                          <span className="block truncate text-sm font-medium">{s.label || s.name}</span>
                          {s.label && <span className="block truncate text-xs text-muted-foreground">{s.name}</span>}
                        </button>
                        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={`Remove ${s.label || s.name}`} onClick={() => removeSaved(s.id)}><Trash2 className="h-4 w-4" /></Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {recent.length > 0 && (
                <section className="px-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recent</h2>
                    <button className="min-h-9 text-xs text-muted-foreground hover:text-foreground" onClick={() => { clearRecent(); setRecent([]); }}>Clear</button>
                  </div>
                  <ul className="mt-1">
                    {recent.map((r, i) => (
                      <li key={i}>
                        <button className="min-h-12 w-full rounded-lg px-2 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => pick(r)}>
                          <span className="block truncate text-sm font-medium">{r.name}</span>
                          {r.detail && <span className="block truncate text-xs text-muted-foreground">{r.detail}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {recent.length === 0 && saved.length === 0 && (
                <p className="px-4 text-sm text-muted-foreground">Search for a business, address or landmark — or tap Directions for a live-traffic route.</p>
              )}
            </>
          )}
          {!userId && <p className="px-4 text-xs text-muted-foreground"><Link to="/auth" className="font-medium text-primary">Sign in</Link> to save places like Home, Work and customers.</p>}
        </div>
      </BottomSheet>

      <SavePlaceSheet open={!!saving} placeName={saving?.name ?? ""} onOpenChange={(o) => !o && setSaving(null)} onSave={doSave} />
    </div>
  );
}
