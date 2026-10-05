import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Clock, MapPin } from "lucide-react";
import { getBookingPage } from "@/lib/booking.functions";

export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: ["booking-page", slug], queryFn: () => getBookingPage({ data: { slug } }) });

export const Route = createFileRoute("/book/$page/")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(pageQuery(params.page));
    if (!p) throw notFound();
    return { name: p.name, description: p.description };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `Book with ${loaderData.name}` : "Booking page";
    const desc = loaderData?.description || (loaderData ? `Pick a time that works for you with ${loaderData.name}.` : "Book a time.");
    return { meta: [
      { title }, { name: "description", content: desc },
      { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ] };
  },
  notFoundComponent: () => <BookingShell><p className="text-center text-muted-foreground">This booking page doesn't exist or is turned off.</p></BookingShell>,
  errorComponent: ({ error }) => <BookingShell><p className="text-center text-destructive">{error.message}</p></BookingShell>,
  component: BookingPage,
});

export function BookingShell({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <div className="min-h-dvh bg-background px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))]">
      <main className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8" style={color ? { borderTop: `4px solid ${color}` } : undefined}>
        {children}
      </main>
      <p className="mt-6 text-center text-xs text-muted-foreground">Scheduling by <span className="text-primary">3ʙɪ</span> Calendar</p>
    </div>
  );
}

function BookingPage() {
  const { page } = Route.useParams();
  const { data: p } = useSuspenseQuery(pageQuery(page));
  if (!p) return null;
  return (
    <BookingShell color={p.color}>
      <h1 className="font-display text-2xl font-bold sm:text-3xl">{p.name}</h1>
      {p.description && <p className="mt-2 whitespace-pre-line text-muted-foreground">{p.description}</p>}
      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Choose a meeting</h2>
      {p.types.length === 0 ? (
        <p className="mt-3 text-muted-foreground">No meeting types are open right now.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {p.types.map((t) => (
            <li key={t.slug}>
              <Link to="/book/$page/$type" params={{ page: p.slug, type: t.slug }}
                className="block rounded-xl border border-border p-4 transition-colors hover:border-primary">
                <div className="font-semibold">{t.name}</div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {t.duration} min</span>
                  {t.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {t.location}</span>}
                </div>
                {t.description && <p className="mt-2 text-sm">{t.description}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </BookingShell>
  );
}
