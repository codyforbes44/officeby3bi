import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Globe2, LifeBuoy, Mail, PiggyBank, Sparkles, Wrench, Zap, Clock } from "lucide-react";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { CtaBand, Faq } from "@/components/landing/ProductPage";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";

const TITLE = "3ʙɪ for Business — Pricing, support and about us";
const DESC = "Office by Ʒʙɪ brings mail, bookings, files, meetings and maps together. Local AI resources and friendly support from Durant, OK, for Bryan County and Texoma.";

export const Route = createFileRoute("/business")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: `${BRAND.appWebsite}/business` },
    ],
    links: [{ rel: "canonical", href: `${BRAND.appWebsite}/business` }],
  }),
  component: BusinessPage,
});

const H2 = "font-display text-2xl font-semibold sm:text-4xl";
const SEC = "mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20";

const INCLUDED = [
  "3ʙɪ Mail on your own domain, with aliases",
  "3ʙɪ Calendar with public booking pages",
  "3ʙɪ Drive with private sharing and links",
  "3ʙɪ Meets video meetings with AI notes",
  "3ʙɪ Maps with live-traffic directions",
  "Install on phone and computer",
  "Email support and setup help",
];

const SUPPORT = [
  { icon: Mail, t: "Email support", d: `Write to ${BRAND.supportEmail} or use the Contact form. A real person answers.` },
  { icon: Wrench, t: "Setup help", d: "We'll walk you through connecting your domain and getting your first address working." },
  { icon: Clock, t: "Reply within 1 business day", d: "Every message gets an answer within one business day." },
];

const VALUES = [
  { icon: PiggyBank, t: "Cost savings", d: "One suite replaces a pile of separate subscriptions for mail, booking, files and meetings." },
  { icon: Zap, t: "Efficiency", d: "The apps work together, so bookings get meeting links and directions and files attach in one tap." },
  { icon: Globe2, t: "Your own name", d: "Everything runs on the domain you already own, so customers see your business." },
];

function BusinessPage() {
  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main">
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 md:pt-16 lg:pb-16">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"><Sparkles className="h-3.5 w-3.5" aria-hidden /> Business</p>
            <h1 className="mt-4 max-w-3xl text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">Run your business for <span className="text-primary">less</span>.</h1>
            <p className="mt-4 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">Five apps on your own domain, free during early access, with a real person to help you set up.</p>
            <nav aria-label="On this page" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
              {[["#pricing", "Pricing"], ["#support", "Support"], ["#about", "About"]].map(([h, l]) => (
                <a key={h} href={h} className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-border bg-card px-4 text-sm hover:border-primary/50">{l}</a>
              ))}
            </nav>
          </div>
        </section>

        <section id="pricing" aria-labelledby="pricing-h" className="scroll-mt-20 border-t border-border/60">
          <div className={SEC}>
            <h2 id="pricing-h" className={H2}>Pricing</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">One plan, everything included.</p>
            <div className="mt-8 max-w-xl rounded-2xl border border-primary/40 bg-card p-6 sm:p-8">
              <p className="text-sm font-medium text-primary">Early access</p>
              <p className="mt-2 font-display text-5xl font-bold">Free</p>
              <p className="mt-1 text-sm text-muted-foreground">Free for now. No card needed. Guests never pay to book or join meetings.</p>
              <ul className="mt-6 grid gap-2.5">
                {INCLUDED.map((i) => (
                  <li key={i} className="flex gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{i}</li>
                ))}
              </ul>
              <Button asChild size="lg" className="mt-6 h-12 w-full sm:w-auto"><Link to="/auth">Start free</Link></Button>
            </div>
          </div>
        </section>

        <section id="support" aria-labelledby="support-h" className="scroll-mt-20 border-t border-border/60 bg-sidebar">
          <div className={SEC}>
            <h2 id="support-h" className={`${H2} flex items-center gap-2`}><LifeBuoy className="h-7 w-7 shrink-0 text-primary" aria-hidden /> Support</h2>
            <ul className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
              {SUPPORT.map((s) => (
                <li key={s.t} className="w-[78%] shrink-0 snap-start rounded-2xl border border-border bg-card p-5 sm:w-auto">
                  <s.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{s.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" size="lg" className="mt-6 h-12"><Link to="/contact">Contact support</Link></Button>
          </div>
        </section>

        <section id="about" aria-labelledby="about-h" className="scroll-mt-20 border-t border-border/60">
          <div className={SEC}>
            <h2 id="about-h" className={H2}>About {BRAND.name}</h2>
            <p className="mt-4 max-w-2xl text-pretty text-muted-foreground sm:text-lg">Office is part of <a href={BRAND.website} className="text-primary hover:underline">{BRAND.name}</a>, your local AI resources provider in {BRAND.location}. We help small businesses and everyday operators across Bryan County and the Texoma region make work simpler. Office brings mail, bookings, files, meetings and maps together on your own domain.</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-3">
              {VALUES.map((v) => (
                <li key={v.t} className="rounded-2xl border border-border bg-card p-5">
                  <v.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{v.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{v.d}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-8 grid grid-cols-3 gap-3 text-center sm:max-w-xl">
              {[["Based in", BRAND.location], ["Serving", "Bryan County"], ["Region", "Texoma"]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-border p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-1 text-sm font-semibold">{v}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <Faq items={[
          { q: "Is it really free?", a: "Yes, during early access. If that changes, we'll tell you well ahead of time." },
          { q: "Do my customers or guests pay anything?", a: "No. Guests book, open shared files and join meetings for free, without an account." },
          { q: "Will you help me connect my domain?", a: "Yes. Send us a message and we'll walk you through the records step by step." },
          { q: "How fast do you reply?", a: "Within one business day." },
        ]} />

        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
