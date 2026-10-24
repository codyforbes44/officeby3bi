import { createFileRoute, Link } from "@tanstack/react-router";
import { H2, HowItWorks, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { SERVICES } from "@/components/landing/parent";

export const Route = createFileRoute("/services/")({
  staticData: { sitemap: true },
  head: () => pageHead("/services", "Ʒʙɪ services — AI setup, websites and apps in Durant, OK", "AI setup and training, websites, custom apps, automation, security checkups and social marketing for small businesses in Durant, Bryan County and Texoma."),
  component: Services,
});

function Services() {
  return (
    <ParentShell eyebrow="Durant, OK · Services" title={<>Want a hand? <span className="text-primary">We do that too.</span></>} intro="Friendly, local help for small businesses around Durant and beyond. Clear prices, plain English, and you own everything we build.">
      <section aria-labelledby="svc-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="svc-h" className={H2}>What we do</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.slug}>
                <Link to="/services/$slug" params={{ slug: s.slug }} className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/60">
                  <s.icon className="size-7 text-primary" aria-hidden />
                  <h3 className="mt-3 font-display text-lg font-semibold">{s.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.tag}</p>
                  <span className="mt-4 text-sm font-medium text-primary">Learn more →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <HowItWorks />
    </ParentShell>
  );
}
