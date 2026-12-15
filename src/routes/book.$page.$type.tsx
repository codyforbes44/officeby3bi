import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { ArrowLeft, CheckCircle2, Clock, MapPin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { createBooking } from "@/lib/booking.functions";
import { MiniMap } from "@/components/maps/MiniMap";
import { SlotPicker } from "@/components/calendar/SlotPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BookingShell, pageQuery } from "@/components/calendar/BookingShell";

export const Route = createFileRoute("/book/$page/$type")({
  staticData: { sitemap: false },
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(pageQuery(params.page));
    const t = p?.types.find((x) => x.slug === params.type);
    if (!p || !t) throw notFound();
    return { name: p.name, type: t.name, duration: t.duration };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.type} with ${loaderData.name}` : "Book a time";
    const desc = loaderData ? `Book a ${loaderData.duration}-minute ${loaderData.type} with ${loaderData.name}.` : "Book a time.";
    return { meta: [
      { title }, { name: "description", content: desc },
      { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ] };
  },
  notFoundComponent: () => <BookingShell><p className="text-center text-muted-foreground">This meeting type isn't available.</p></BookingShell>,
  errorComponent: ({ error }) => <BookingShell><p className="text-center text-destructive">{(error as Error).message}</p></BookingShell>,
  component: BookType,
});

function BookType() {
  const { page, type } = Route.useParams();
  const { data: p } = useSuspenseQuery(pageQuery(page));
  const t = p!.types.find((x) => x.slug === type)!;
  const book = useServerFn(createBooking);
  const [slot, setSlot] = useState<string | null>(null);
  const [done, setDone] = useState<{ token: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const [answers, setAnswers] = useState<Record<string, string>>({});

  async function submit() {
    if (!slot) return;
    setBusy(true);
    try {
      const r = await book({ data: { slug: page, type, start: slot, ...form, answers, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      setDone({ token: r.token });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't book that time");
      if (e instanceof Error && e.message.includes("taken")) setSlot(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <BookingShell color={p!.color}>
      <Link to="/book/$page" params={{ page }} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> {p!.name}</Link>
      <h1 className="font-display text-2xl font-bold">{t.name}</h1>
      <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {t.duration} min</span>
        {t.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {t.location}</span>}
      </div>
      {t.description && <p className="mt-3 text-sm">{t.description}</p>}
      {t.address && <MiniMap address={t.address} page={page} type={type} />}

      <div className="mt-6">
        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-3 font-display text-xl font-semibold">You're booked</h2>
            <p className="mt-1 text-muted-foreground">{format(new Date(slot!), "EEEE, MMMM d 'at' h:mm a")}</p>
            <p className="mt-3 text-sm text-muted-foreground">A confirmation is on its way to {form.email}.</p>
            <Button asChild variant="outline" className="mt-4"><Link to="/booking/$token" params={{ token: done.token }}>Manage booking</Link></Button>
          </div>
        ) : !slot ? (
          <SlotPicker slug={page} type={type} onPick={setSlot} />
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
              <span className="font-medium">{format(new Date(slot), "EEE, MMM d 'at' h:mm a")}</span>
              <Button type="button" variant="link" size="sm" onClick={() => setSlot(null)}>Change</Button>
            </div>
            <div><Label htmlFor="bk-name">Name</Label><Input id="bk-name" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label htmlFor="bk-email">Email</Label><Input id="bk-email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label htmlFor="bk-phone">Phone (optional)</Label><Input id="bk-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            {t.questions.map((q) => (
              <div key={q.id}><Label htmlFor={`q-${q.id}`}>{q.label}{q.required ? "" : " (optional)"}</Label>
                <Input id={`q-${q.id}`} required={q.required} value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} /></div>
            ))}
            <div><Label htmlFor="bk-notes">Anything to share? (optional)</Label><Textarea id="bk-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <Button type="submit" className="w-full min-h-11" disabled={busy}>{busy ? "Booking…" : "Confirm booking"}</Button>
          </form>
        )}
      </div>
    </BookingShell>
  );
}
