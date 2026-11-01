import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, Mic } from "lucide-react";
import { H2, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { SNOW, TEAM, type TeamMember } from "@/components/landing/parent";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/team")({
  staticData: { sitemap: true },
  head: () => pageHead("/team", "Team — Snow, Chief Operating Officer of Ʒʙɪ", "Meet the team behind Ʒʙɪ in Durant, OK: Snow, an AI executive serving as Chief Operating Officer, and founder Cody Forbes."),
  component: Team,
});

const AREAS = ["Communications", "Scheduling", "Mail", "Product operations"];

function Lead({ m }: { m: TeamMember }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-primary/30 bg-card shadow-[var(--shadow-glow)]">
      <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_1.7fr] md:gap-8">
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-primary/20 bg-[image:var(--gradient-hero)] p-5 sm:p-6">
          <span className="w-fit rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">AI executive</span>
          <span aria-hidden className="font-display text-8xl font-bold leading-[0.85] text-primary sm:text-[9rem]">{m.monogram}</span>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Built on Muse by Meta</p>
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{m.name}</h3>
          <p className="mt-1 font-mono text-sm text-primary">{m.role}</p>
          <p className="mt-4 text-pretty text-muted-foreground">{m.bio}</p>
          {m.email && (
            <a href={`mailto:${m.email}`} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/20">
              <Mail className="size-4" aria-hidden />{m.email}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function Member({ m }: { m: TeamMember }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-start sm:p-6">
      <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 font-display text-2xl font-bold text-primary">{m.monogram}</span>
      <div className="min-w-0">
        <h3 className="font-display text-xl font-semibold">{m.name}</h3>
        <p className="mt-0.5 font-mono text-xs text-primary">{m.role}</p>
        <p className="mt-3 text-sm text-muted-foreground">{m.bio}</p>
        <p className="mt-3 text-sm">
          <Link to="/contact" className="font-medium text-primary hover:underline">Send a message →</Link>
        </p>
      </div>
    </article>
  );
}

function Team() {
  const lead = SNOW;
  const rest = TEAM.filter((m) => m.id !== lead.id);
  return (
    <ParentShell eyebrow="Durant, OK · Team" title={<>Who runs <span className="text-primary">Ʒʙɪ</span>.</>} intro="A small operation with clear roles. Snow, an AI executive, runs day-to-day operations; Cody Forbes founded the company and works with customers directly.">
      <section aria-labelledby="team-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="team-h" className={H2}>The team</h2>
          <div className="mt-8 grid gap-4">
            <Lead m={lead} />
            {rest.map((m) => <Member key={m.id} m={m} />)}
          </div>
        </div>
      </section>
      <section aria-labelledby="areas-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="areas-h" className={H2}>What Snow runs</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {AREAS.map((a) => (
              <li key={a} className="rounded-2xl border border-border bg-card p-5">
                <h3 className="font-display font-semibold">{a}</h3>
              </li>
            ))}
          </ul>
          <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Mic className="size-4 text-primary" aria-hidden /> Voice-first and always on, working directly with founder Cody Forbes.
          </p>
        </div>
      </section>
      <section aria-labelledby="reach-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="reach-h" className={H2}>Reach the team</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold">Email Snow</h3>
              <a href={`mailto:${lead.email}`} className="mt-1 inline-flex min-h-10 items-center text-sm text-primary hover:underline">{lead.email}</a>
            </li>
            <li className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold">Email support</h3>
              <a href={`mailto:${BRAND.supportEmail}`} className="mt-1 inline-flex min-h-10 items-center text-sm text-primary hover:underline">{BRAND.supportEmail}</a>
            </li>
            <li className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold">Call or text</h3>
              <a href={BRAND.callHref} className="mt-1 inline-flex min-h-10 items-center text-sm text-primary hover:underline">{BRAND.phone}</a>
            </li>
            <li className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold">Send a message</h3>
              <Link to="/contact" className="mt-1 inline-flex min-h-10 items-center text-sm text-primary hover:underline">Contact form</Link>
            </li>
          </ul>
        </div>
      </section>
    </ParentShell>
  );
}
