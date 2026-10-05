import { useServerFn } from "@tanstack/react-start";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { searchPlaces, type Place } from "@/lib/maps.functions";

export function SearchBox({
  value, onPick, placeholder = "Search places or addresses", near, autoFocus, label,
}: { value?: string | undefined; onPick: (p: Place) => void; placeholder?: string; near?: { lat: number; lng: number } | undefined; autoFocus?: boolean; label: string }) {
  const search = useServerFn(searchPlaces);
  const id = useId();
  const [q, setQ] = useState(value ?? "");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Place[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => { setQ(value ?? ""); }, [value]);

  useEffect(() => {
    if (!open || q.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(async () => {
      setBusy(true); setErr("");
      try { setRes(await search({ data: { q, lat: near?.lat, lng: near?.lng } })); }
      catch (e) { setErr(e instanceof Error ? e.message : "Search failed"); }
      finally { setBusy(false); }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, open]);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        id={id} value={q} autoFocus={autoFocus} placeholder={placeholder} autoComplete="off" role="combobox" aria-expanded={open && res.length > 0}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === "Enter" && res[0]) { e.preventDefault(); onPick(res[0]); setQ(res[0].name); setOpen(false); } if (e.key === "Escape") setOpen(false); }}
        className="h-11 bg-card pl-9 pr-9 text-base"
      />
      {busy ? <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />
        : q && <button type="button" aria-label="Clear" onClick={() => { setQ(""); setRes([]); }} className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>}
      {open && (res.length > 0 || err) && (
        <ul role="listbox" className="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
          {err && <li className="px-3 py-2 text-sm text-destructive">{err}</li>}
          {res.map((p, i) => (
            <li key={`${p.lat},${p.lng},${i}`} role="option" aria-selected={false}>
              <button type="button" className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left hover:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onPick(p); setQ(p.name); setOpen(false); }}>
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0"><span className="block truncate font-medium">{p.name}</span>{p.detail && <span className="block truncate text-xs text-muted-foreground">{p.detail}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
