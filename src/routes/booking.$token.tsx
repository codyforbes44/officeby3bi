import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";
import { cancelManagedBooking, getManagedBooking, rescheduleManagedBooking } from "@/lib/booking.functions";
import { SlotPicker } from "@/components/calendar/SlotPicker";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BookingShell } from "@/components/calendar/BookingShell";

export const Route = createFileRoute("/booking/$token")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Manage your booking — 3ʙɪ Calendar" }, { name: "description", content: "Cancel or reschedule your booking." },
    { property: "og:title", content: "Manage your booking" }, { property: "og:description", content: "Cancel or reschedule your booking." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: Manage,
});

function Manage() {
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const get = useServerFn(getManagedBooking);
  const cancel = useServerFn(cancelManagedBooking);
  const reschedule = useServerFn(rescheduleManagedBooking);
  const valid = /^[a-f0-9]{48}$/.test(token);
  const { data: b, isLoading } = useQuery({ queryKey: ["managed", token], queryFn: () => get({ data: { token } }), enabled: valid });
  const [mode, setMode] = useState<"view" | "cancel" | "move">("view");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  if (!valid || (!isLoading && !b)) return <BookingShell><p className="text-center text-muted-foreground">We couldn't find this booking.</p></BookingShell>;
  if (!b) return <BookingShell><p className="text-center text-muted-foreground">Loading…</p></BookingShell>;

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast.success(ok); setMode("view"); qc.invalidateQueries({ queryKey: ["managed", token] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  }

  const when = format(new Date(b.start), "EEEE, MMMM d, yyyy 'at' h:mm a");
  return (
    <BookingShell>
      <p className="text-sm text-muted-foreground">{b.pageName}</p>
      <h1 className="font-display text-2xl font-bold">{b.typeName}</h1>
      <p className={`mt-2 text-lg ${b.status === "cancelled" ? "line-through text-muted-foreground" : ""}`}>{when}</p>
      {b.location && <p className="text-sm text-muted-foreground">{b.location}</p>}
      {b.status === "cancelled" ? (
        <div className="mt-6 space-y-3">
          <p className="font-medium">This booking was cancelled.</p>
          <Button asChild><Link to="/book/$page" params={{ page: b.pageSlug }}>Book a new time</Link></Button>
        </div>
      ) : b.past ? (
        <p className="mt-6 text-muted-foreground">This booking has already happened.</p>
      ) : mode === "cancel" ? (
        <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => cancel({ data: { token, reason } }), "Booking cancelled"); }}>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" rows={3} aria-label="Reason" />
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" disabled={busy}>Cancel booking</Button>
            <Button type="button" variant="outline" onClick={() => setMode("view")}>Keep it</Button>
          </div>
        </form>
      ) : mode === "move" && b.typeSlug ? (
        <div className="mt-6 space-y-3">
          <SlotPicker slug={b.pageSlug} type={b.typeSlug} token={token} onPick={(iso) => run(() => reschedule({ data: { token, start: iso } }), "Booking moved")} />
          <Button variant="outline" onClick={() => setMode("view")}>Back</Button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          {b.typeSlug && <Button onClick={() => setMode("move")}>Reschedule</Button>}
          <Button variant="outline" onClick={() => setMode("cancel")}>Cancel</Button>
        </div>
      )}
    </BookingShell>
  );
}
