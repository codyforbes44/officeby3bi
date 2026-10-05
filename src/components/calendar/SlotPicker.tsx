import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { addDays, format } from "date-fns";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { getOpenSlots } from "@/lib/booking.functions";
import { Button } from "@/components/ui/button";

const SPAN = 14;

/** Shows open times for a meeting type in the visitor's own time zone. */
export function SlotPicker({ slug, type, token, onPick }: { slug: string; type: string; token?: string; onPick: (iso: string) => void }) {
  const fetchSlots = useServerFn(getOpenSlots);
  const [offset, setOffset] = useState(0);
  const from = format(addDays(new Date(), offset - 1), "yyyy-MM-dd");
  const to = format(addDays(new Date(), offset + SPAN), "yyyy-MM-dd");
  const { data, isLoading, error } = useQuery({
    queryKey: ["slots", slug, type, from, to, token],
    queryFn: () => fetchSlots({ data: { slug, type, from, to, ...(token ? { token } : {}) } }),
  });
  const [day, setDay] = useState<string | null>(null);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // Re-group by the visitor's local date.
  const byLocal = new Map<string, string[]>();
  for (const list of Object.values(data ?? {})) for (const iso of list) {
    const k = format(new Date(iso), "yyyy-MM-dd");
    byLocal.set(k, [...(byLocal.get(k) ?? []), iso]);
  }
  const days = Array.from({ length: SPAN }, (_, i) => format(addDays(new Date(), offset + i), "yyyy-MM-dd"));
  const selected = day && byLocal.has(day) ? day : days.find((d) => byLocal.has(d)) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Earlier dates" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - SPAN))}><ChevronLeft className="h-4 w-4" /></Button>
        <div className="flex flex-1 gap-1.5 overflow-x-auto pb-1">
          {days.map((d) => {
            const has = byLocal.has(d);
            const dt = new Date(`${d}T12:00`);
            return (
              <button key={d} disabled={!has} onClick={() => setDay(d)} aria-pressed={selected === d}
                className={`flex min-w-14 flex-col items-center rounded-lg border px-2 py-2 text-sm transition-colors ${selected === d ? "border-primary bg-primary text-primary-foreground" : has ? "border-border hover:border-primary" : "border-transparent text-muted-foreground/50"}`}>
                <span className="text-xs">{format(dt, "EEE")}</span>
                <span className="text-lg font-semibold">{format(dt, "d")}</span>
                <span className="text-[10px]">{format(dt, "MMM")}</span>
              </button>
            );
          })}
        </div>
        <Button variant="ghost" size="icon" aria-label="Later dates" onClick={() => setOffset((o) => o + SPAN)}><ChevronRight className="h-4 w-4" /></Button>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : error ? (
        <p className="text-sm text-destructive">{(error as Error).message}</p>
      ) : selected ? (
        <div>
          <p className="mb-2 text-sm text-muted-foreground">{format(new Date(`${selected}T12:00`), "EEEE, MMMM d")} · times in {tz.replace(/_/g, " ")}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {byLocal.get(selected)!.map((iso) => (
              <Button key={iso} variant="outline" onClick={() => onPick(iso)} className="min-h-11">{format(new Date(iso), "h:mm a")}</Button>
            ))}
          </div>
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">No open times in these dates. Try later dates.</p>
      )}
    </div>
  );
}
