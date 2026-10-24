import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { H2, HowItWorks, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { TOOLS } from "@/components/landing/parent";

export const Route = createFileRoute("/solutions")({
  staticData: { sitemap: true },
  head: () => pageHead("/solutions", "Ʒʙɪ AI tools — 8 ready-to-use apps from Durant, OK", "BookMe, Browser, LinkDen, Office, OS, PlanIt, SixVox and Voice — ready-to-use AI tools made by Ʒʙɪ in Durant, OK, with local help to set them up."),
  component: Solutions,
});

function Solutions() {
  return (
    <ParentShell eyebrow="Durant, OK · Solutions" title={<>Ready-to-use <span className="text-primary">AI tools</span>.</>} intro="Made by Ʒʙɪ. Pick one, try it, and we'll help you set it up — no jargon, and you own your accounts.">
      <section aria-labelledby="tools-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="tools-h" className={H2}>All 8 tools</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map((t) => {
              const inner = (<>
                <t.icon className="size-7 text-primary" aria-hidden />
                <h3 className="mt-3 flex items-center gap-1 font-display text-lg font-semibold">{t.name}<ArrowUpRight className="size-4 text-muted-foreground" aria-hidden /></h3>
                <p className="mt-1 text-sm">{t.tag}</p>
                <p className="mt-3 text-xs text-muted-foreground">For: {t.who}</p>
              </>);
              const cls = "flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/60";
              return <li key={t.id}>{t.href === "/" ? <Link to="/" className={cls}>{inner}</Link> : <a href={t.href} target="_blank" rel="noopener" className={cls}>{inner}</a>}</li>;
            })}
          </ul>
        </div>
      </section>
      <section aria-labelledby="together-h" className="border-t border-border/60 bg-sidebar">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="together-h" className={H2}>How they work together</h2>
          <ul className="mt-6 grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
            <li className="rounded-2xl border border-border bg-card p-5"><b className="text-foreground">Never miss a customer.</b> Voice or SixVox answers the call, BookMe books the visit, Office sends the confirmation from your own address.</li>
            <li className="rounded-2xl border border-border bg-card p-5"><b className="text-foreground">Keep the week on track.</b> PlanIt lays out what's due, and OS puts mail, calendar and files on one screen.</li>
            <li className="rounded-2xl border border-border bg-card p-5"><b className="text-foreground">Get found.</b> Browser builds the site; LinkDen gives student-athletes a safe page to share.</li>
          </ul>
        </div>
      </section>
      <HowItWorks />
    </ParentShell>
  );
}
