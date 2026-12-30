import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Plus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DomainStart } from "./DomainStart";
import { ProductMock } from "./ProductMock";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { PRODUCTS, type ProductId } from "./products";
import { BRAND } from "@/lib/brand";

export type ProductPageProps = {
  id: ProductId;
  headline: React.ReactNode;
  lead: string;
  features: { icon: LucideIcon; t: string; d: string }[];
  note?: string;
  showcase?: { src: string; alt: string; width: number; height: number; labels: string[] };
  /** Replaces the static showcase labels and image with an interactive product view. */
  showcaseContent?: React.ReactNode;
  /** Replaces the domain field in the hero (e.g. a "try it" box). */
  heroAction?: React.ReactNode;
  /** Optional numbered "how it works" strip. */
  steps?: { title: string; steps: { t: string; d: string }[] };
  faq?: { q: string; a: string }[];
};

/** Showcase picture as a dimmed, gently breathing hero background. */
export function HeroBackdrop({ src }: { src: string }) {
  const stableSrc = src.split("?")[0];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <img src={stableSrc} alt="" className="hero-pulse-image absolute inset-0 h-full w-full object-cover object-[70%_center] opacity-60 md:object-right md:opacity-80" />
      <div className="absolute inset-0 bg-background/70 md:bg-transparent md:bg-gradient-to-r md:from-background md:via-background/85 md:to-background/30" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
      <div className="hero-pulse-glow absolute inset-0 bg-[image:var(--gradient-hero)]" />
    </div>
  );
}

export function ProductPage({ id, headline, lead, features, note, showcase, showcaseContent, heroAction, steps, faq }: ProductPageProps) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return null;
  const others = PRODUCTS.filter((x) => x.id !== id);
  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden">
          {showcase ? <HeroBackdrop src={showcase.src} /> : <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />}
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:pt-16 lg:grid-cols-2 lg:gap-14 lg:py-24">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <p.icon className="h-3.5 w-3.5" aria-hidden /> {p.name}{p.soon && " · New"}
              </p>
              <h1 className="mt-4 text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{headline}</h1>
              <p className="mt-4 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">{lead}</p>
              <div className="mt-7">{heroAction ?? <DomainStart id={`${id}-domain`} />}</div>
              {note && <p className="mt-3 text-sm text-muted-foreground">{note}</p>}
            </div>
            <div className="mx-auto w-full max-w-md lg:max-w-none"><ProductMock id={id} /></div>
          </div>
        </section>

        {showcase && (
          <section aria-labelledby="showcase" className="border-t border-border/60">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
              <h2 id="showcase" className="font-display text-2xl font-semibold sm:text-4xl">See it in action</h2>
              {showcaseContent ?? (
                <>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {showcase.labels.map((l) => (
                      <li key={l} className="rounded-md border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{l}</li>
                    ))}
                  </ul>
                  <img src={showcase.src} alt={showcase.alt} width={showcase.width} height={showcase.height} loading="lazy" decoding="async" className="mt-6 h-auto w-full rounded-2xl border border-border" />
                </>
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="features" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="features" className="font-display text-2xl font-semibold sm:text-4xl">What you get</h2>
            <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-4">
              {features.map((f) => (
                <div key={f.t} className="w-[78%] shrink-0 snap-start rounded-lg border border-primary/15 bg-card p-5 sm:w-auto">
                  <f.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{f.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {steps && (
          <section aria-labelledby="how" className="border-t border-border/60">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
              <h2 id="how" className="font-display text-2xl font-semibold sm:text-4xl">{steps.title}</h2>
              <ol className="mt-8 grid gap-3 md:grid-cols-3 md:gap-4">
                {steps.steps.map((s, i) => (
                  <li key={s.t} className="flex gap-4 rounded-lg border border-primary/15 bg-card p-5 md:flex-col md:gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
                    <span className="min-w-0"><span className="block font-semibold">{s.t}</span><span className="mt-1 block text-sm text-muted-foreground">{s.d}</span></span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {faq && <Faq items={faq} />}

        <section aria-labelledby="suite" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="suite" className="font-display text-2xl font-semibold sm:text-3xl">Included with the suite</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {others.map((o) => (
                <li key={o.id}>
                  <Link to={o.to} className="group flex h-full min-h-14 items-center gap-3 rounded-lg border border-primary/15 bg-card p-4 hover:border-primary/50">
                    <o.icon className="h-6 w-6 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{o.name}</span><span className="block text-sm text-muted-foreground">{o.tag}</span></span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="border-t border-border/60">
      <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-14 text-center sm:px-6 md:py-24">
        <h2 className="text-balance font-display text-3xl font-semibold sm:text-4xl">Start free. <span className="text-primary">Make it yours.</span></h2>
        <p className="mt-3 text-muted-foreground">Mail, Calendar, Drive, Meets and Maps — one account.</p>
        <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {["Free during early access", "No card required", "No domain transfer"].map((x) => (
            <li key={x} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-primary" aria-hidden />{x}</li>
          ))}
        </ul>
        <Button asChild size="lg" className="mt-7 h-12"><Link to="/auth" search={{ mode: "up" }}>Start free <ArrowRight className="size-4" aria-hidden /></Link></Button>
        <p className="mt-3 text-sm text-muted-foreground">Connect your domain when you're ready.</p>
        <Button asChild variant="link" className="mt-2 h-11 md:h-9"><Link to="/auth">Already have an account? Sign in</Link></Button>
      </div>
    </section>
  );
}

export function productHead(title: string, description: string, image?: string) {
  const img = image ? `https://3bi.io/${image}?v=11` : undefined;
  const product = image?.replace(/^og-/, "").replace(/\.jpg$/, "");
  const url = product ? `${BRAND.website}/products/${product}` : undefined;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      ...(url ? [{ property: "og:url", content: url }] : []),
      { name: "twitter:card", content: "summary_large_image" },
      ...(img ? [
        { property: "og:image", content: img },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:image", content: img },
      ] : []),
    ],
    links: url ? [{ rel: "canonical", href: url }] : [],
  };
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section aria-labelledby="faq" className="border-t border-border/60">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
        <h2 id="faq" className="font-display text-2xl font-semibold sm:text-4xl">Questions</h2>
        <div className="mt-6 divide-y divide-border rounded-lg border border-primary/15 bg-card">
          {items.map((f) => (
            <details key={f.q} className="group px-5">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">{f.q}</span>
                <Plus className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden />
              </summary>
              <p className="pb-5 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
