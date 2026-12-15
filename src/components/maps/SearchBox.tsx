import { Clock, Loader2, MapPin, Search, Star, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { searchPlaces, type Place } from "@/lib/maps-client";

export type Suggestion = Place & { kind: "recent" | "saved" };

export function SearchBox({
  value, onPick, placeholder = "Search places or addresses", near, autoFocus, label, suggestions = [], onFocus, onClear,
}: {
  value?: string | undefined; onPick: (p: Place) => void; placeholder?: string; near?: { lat: number; lng: number } | undefined;
  autoFocus?: boolean; label: string; suggestions?: Suggestion[]; onFocus?: () => void; onClear?: () => void;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [q, setQ] = useState(value ?? "");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Place[]>([]);
  const [err, setErr] = useState("");
  const [empty, setEmpty] = useState(false);
  const [active, setActive] = useState(-1);
  const [nonce, setNonce] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { setQ(value ?? ""); }, [value]);

  useEffect(() => {
    setActive(-1);
    if (!open || q.trim().length < 2) { setRes([]); setErr(""); setEmpty(false); return; }
    const t = setTimeout(async () => {
      setBusy(true); setErr(""); setEmpty(false);
      try { const r = await searchPlaces({ data: { q, lat: near?.lat, lng: near?.lng } }); setRes(r); setEmpty(r.length === 0); }
      catch (e) { setRes([]); setErr(e instanceof Error && e.message === "Sign in to keep searching" ? e.message : navigator.onLine ? "Search isn't responding right now." : "You're offline."); }
      finally { setBusy(false); }
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, open, nonce]);

  const showSuggestions = open && q.trim().length < 2 && suggestions.length > 0;
  const items: (Place & { kind?: Suggestion["kind"] })[] = showSuggestions ? suggestions : res;
  const listOpen = open && (items.length > 0 || !!err || empty);

  function choose(p: Place) { onPick(p); setQ(p.name); setOpen(false); input.current?.blur(); }

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        ref={input} id={id} value={q} autoFocus={autoFocus} placeholder={placeholder} autoComplete="off" enterKeyHint="search"
        role="combobox" aria-expanded={listOpen} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => { setOpen(true); onFocus?.(); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length - 1, a + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
          else if (e.key === "Enter") { const p = items[active >= 0 ? active : 0]; if (p) { e.preventDefault(); choose(p); } }
          else if (e.key === "Escape") setOpen(false);
        }}
        className="h-12 rounded-xl bg-card pl-9 pr-10 text-base"
      />
      {busy ? <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden />
        : q && <button type="button" aria-label={`Clear ${label.toLowerCase()}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { setQ(""); setRes([]); onClear?.(); input.current?.focus(); }} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><X className="h-4 w-4" /></button>}
      {listOpen && (
        <ul id={listId} role="listbox" aria-label={showSuggestions ? "Recent and saved places" : "Search results"} className="absolute z-30 mt-1 max-h-[min(20rem,50dvh)] w-full overflow-auto overscroll-contain rounded-xl border border-border bg-popover p-1 shadow-lg">
          {err && (
            <li className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-destructive">
              {err}
              {err === "Sign in to keep searching" ? <Link to="/auth" className="min-h-9 rounded-md px-2 font-medium text-primary" onMouseDown={(e) => e.preventDefault()}>Sign in</Link> : <button type="button" className="min-h-9 rounded-md px-2 font-medium text-primary" onMouseDown={(e) => e.preventDefault()} onClick={() => setNonce((n) => n + 1)}>Try again</button>}
            </li>
          )}
          {empty && !err && <li className="px-3 py-3 text-sm text-muted-foreground">No places match “{q.trim()}”. Try a street, city or business name.</li>}
          {items.map((p, i) => {
            const Icon = p.kind === "recent" ? Clock : p.kind === "saved" ? Star : MapPin;
            return (
              <li key={`${p.lat},${p.lng},${i}`} id={`${listId}-${i}`} role="option" aria-selected={active === i}>
                <button type="button" tabIndex={-1} className={`flex min-h-12 w-full items-start gap-3 rounded-lg px-3 py-2 text-left hover:bg-accent ${active === i ? "bg-accent" : ""}`}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)}>
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0"><span className="block truncate font-medium">{p.name}</span>{p.detail && <span className="block truncate text-xs text-muted-foreground">{p.detail}</span>}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
