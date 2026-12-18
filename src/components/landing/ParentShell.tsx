import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Globe2, Phone } from "lucide-react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { CtaBand } from "./ProductPage";
import { STEPS } from "./parent";
import { BRAND } from "@/lib/brand";

export const H2 = "font-display text-2xl font-semibold sm:text-4xl";

export function pageHead(path: string, title: string, desc: string) {
  const url = `${BRAND.website}${path}`;
  return {
    meta: [
      { title }, { name: "description", content: desc },
      { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function ParentShell({ eyebrow, title, intro, children }: { eyebrow: string; title: ReactNode; intro: string; children: ReactNode }) {
  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main">
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 md:pt-16">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"><Globe2 className="size-3.5" aria-hidden /> {eyebrow}</p>
            <h1 className="mt-4 max-w-3xl text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{title}</h1>
            <p className="mt-4 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">{intro}</p>
            <p className="mt-5 text-sm text-muted-foreground">Rather talk? <a href={BRAND.callHref} className="inline-flex min-h-10 items-center gap-1 font-medium text-primary hover:underline"><Phone className="size-4" aria-hidden />Call or text {BRAND.phoneIntl}</a></p>
          </div>
        </section>
        {children}
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}

export function HowItWorks() {
  return (
    <section aria-labelledby="how-h" className="border-t border-border/60">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <h2 id="how-h" className={H2}>Getting started is easy</h2>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-2xl border border-border bg-card p-5">
              <span className="font-mono text-xs text-primary">0{i + 1}</span>
              <h3 className="mt-2 font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
        <Link to="/get-started" className="mt-6 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">Not sure where to start? Take the 20-second quiz →</Link>
      </div>
    </section>
  );
}
