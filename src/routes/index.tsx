import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import {
  ArrowRight, Bell, Briefcase, CalendarDays, Check, HardDrive, Lock, Mail, Paperclip, Plug,
  Shield, Sparkles, Users, Video, MapPin, Wrench,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import heroBg from "@/assets/hero-bg.jpg";
import mailShot from "@/assets/mail-showcase.jpg";
import calShot from "@/assets/calendar-showcase.jpg";
import driveShot from "@/assets/drive-showcase.jpg";
import meetShot from "@/assets/meet-showcase.jpg";
import mapsShot from "@/assets/maps-showcase.jpg";
import intShot from "@/assets/integrations-showcase.jpg";
import { DomainStart } from "@/components/landing/DomainStart";
import { ProductMock } from "@/components/landing/ProductMock";
import { CtaBand, Faq } from "@/components/landing/ProductPage";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { PRODUCTS, type ProductId } from "@/components/landing/products";

const currentHost = createIsomorphicFn()
  .server(() => getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "")
  .client(() => window.location.host);

const TITLE = "3ʙɪ — Mail, Calendar, Drive, Meets & Maps on your own domain";
const DESC = "The 3ʙɪ productivity suite: business email, online booking, private file storage, video meetings and maps with directions, all on the domain you already own.";

export const Route = createFileRoute("/")({
  // calendar.* / drive.* / meet.* / maps.* hosts open their app instead of the suite homepage.
  beforeLoad: () => {
    if (/^calendar\./i.test(currentHost())) throw redirect({ to: "/calendar" });
    if (/^drive\./i.test(currentHost())) throw redirect({ to: "/drive" });
    if (/^meet\./i.test(currentHost())) throw redirect({ to: "/products/meet" });
    if (/^maps\./i.test(currentHost())) throw redirect({ to: "/maps" });
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://3bi.io/og.jpg?v=5" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "https://3bi.io/og.jpg?v=5" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const TOGETHER = [
  { icon: CalendarDays, t: "Bookings land in your inbox", d: "Every new or cancelled booking arrives as a notice in Mail." },
  { icon: Mail, t: "Invites from your address", d: "Guests get confirmations from hello@yourbusiness." },
  { icon: Paperclip, t: "Attach from Drive", d: "Add Drive files to email, or save attachments to Drive." },
  { icon: Video, t: "Meetings that file themselves", d: "Recordings go to Drive; AI notes arrive in Mail." },
  { icon: MapPin, t: "Directions in every booking", d: "In-person bookings show a map, and confirmations include a live-traffic directions link." },
  { icon: Sparkles, t: "AI that asks first", d: "Summaries, replies and cleanup — nothing changes until you approve." },
  { icon: Bell, t: "One set of alerts", d: "Mail, bookings and reminders in one place on every device." },
];

const STEPS = [
  { t: "Create your account", d: "Sign up with Google or email in seconds." },
  { t: "Connect your domain", d: "Copy a few DNS records. No domain transfer." },
  { t: "Use every app", d: "Send mail, share a booking link, store files, meet and give directions right away." },
];

const AUDIENCES = [
  { icon: Wrench, t: "Service businesses", d: "Cleaners, salons, trades and studios taking bookings online." },
  { icon: Briefcase, t: "Freelancers & consultants", d: "A pro address, a booking link and a place for client files." },
  { icon: Users, t: "Small teams", d: "Shared folders and addresses without enterprise complexity." },
];

const TRUST = ["Your domain stays where it is", "Keep existing Outlook or Google mail", "Mail and files visible only to you", "Email content safely isolated", "AI changes only after your review", "Installs on phone and desktop"];

const STRIP = ["Your own domain", "No ads, ever", "Guests need no account", "Installs on any device"];

const SHOWCASES = [
  { name: "3ʙɪ Mail", to: "/products/mail", src: mailShot, alt: "3ʙɪ Mail inbox with aliases and an AI summary" },
  { name: "3ʙɪ Calendar", to: "/products/calendar", src: calShot, alt: "3ʙɪ Calendar booking page and week view" },
  { name: "3ʙɪ Drive", to: "/products/drive", src: driveShot, alt: "3ʙɪ Drive files with previews and share links" },
  { name: "3ʙɪ Meets", to: "/products/meet", src: meetShot, alt: "3ʙɪ Meets video call with live captions" },
  { name: "3ʙɪ Maps", to: "/products/maps", src: mapsShot, alt: "3ʙɪ Maps with a live-traffic route" },
  { name: "Integrations", to: "/integrations", src: intShot, alt: "3ʙɪ connecting to your domain, calendars and AI tools" },
] as const;

const FAQ = [
  { q: "Do I need to move my domain?", a: "No. Your domain stays with your provider (GoDaddy, Cloudflare, Namecheap…). You only add a few records." },
  { q: "Will my current email stop working?", a: "Not if you use a subdomain like inbox.yourbusiness.com — your existing Outlook or Google mail keeps working." },
  { q: "Do I have to use every app?", a: "No. One account opens Mail, Calendar, Drive, Meets and Maps — use whichever you need." },
  { q: "How do customers book with me?", a: "Create a booking page in Calendar, add meeting types and hours, then share the link." },
  { q: "How much can I store in Drive?", a: "There's no overall limit today; single files can be up to 5 GB." },
  { q: "Is Maps included?", a: "Yes. Maps is included with every account and powered by Mapbox, with business search and live-traffic directions. Guests can open it without signing in." },
  { q: "When is Meets available?", a: "Meets is live now at meet.3bi.io — included with every account, guests join by link with no sign-up." },
];

function Home() {
  const [tab, setTab] = useState<ProductId>("mail");
  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="relative">
          {/* Layered hero backdrop: image → scrim for text contrast → lime gradient touch.
              The image and lime glow breathe on slow, offset pulses. */}
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="hero-pulse-image absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${heroBg})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/45 to-background/20 max-lg:from-background max-lg:via-background/60" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />
            <div className="hero-pulse-glow absolute inset-0 bg-[image:var(--gradient-hero)]" />
          </div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-24">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Mail · Calendar · Drive · Meets · Maps
              </p>
              <h1 className="mt-4 text-balance font-display text-[2.5rem] font-bold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
                Your business, on <span className="text-primary">your own</span> domain.
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
                Email, bookings, files, video meetings and maps in one private suite — at hello@yourbusiness.com, with AI that never acts without you.
              </p>
              <div className="mt-7"><DomainStart id="hero-domain" /></div>
              <p className="mt-3 text-sm text-muted-foreground">Free to start · No domain transfer · Any provider</p>
            </div>
            <div className="mx-auto w-full min-w-0 max-w-md lg:max-w-none">
              <div role="tablist" aria-label="Preview an app" className="-mx-4 mb-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-1 sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:p-1 sm:px-1">
                {PRODUCTS.map((p) => (
                  <button
                    key={p.id}
                    role="tab"
                    aria-selected={tab === p.id}
                    onClick={() => setTab(p.id)}
                    className={`flex min-h-11 shrink-0 snap-start items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors motion-reduce:transition-none sm:rounded-xl sm:border-0 sm:px-2 ${tab === p.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground sm:bg-transparent"}`}
                  >
                    <p.icon className="h-4 w-4" aria-hidden />{p.short}
                  </button>
                ))}
              </div>
              <div role="tabpanel" key={tab} className="animate-in fade-in duration-300 motion-reduce:animate-none"><ProductMock id={tab} /></div>
            </div>
          </div>
        </section>

        <section aria-label="Why 3ʙɪ" className="border-t border-border/60 bg-sidebar">
          <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-3 px-4 py-5 text-sm sm:px-6 md:grid-cols-4">
            {STRIP.map((x) => <li key={x} className="flex min-w-0 items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" aria-hidden /><span className="min-w-0">{x}</span></li>)}
          </ul>
        </section>

        <section aria-labelledby="suite" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="suite" className="text-balance font-display text-3xl font-semibold sm:text-4xl">Five apps. One account.</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">Talk to customers, take bookings, keep files, meet and help customers find you — without stitching together five subscriptions.</p>
            <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-5 lg:gap-4">
              {PRODUCTS.map((p) => (
                <Link key={p.id} to={p.to} className="group flex w-[80%] shrink-0 snap-start flex-col rounded-2xl border border-border bg-card p-5 hover:border-primary/50 sm:w-auto">
                  <div className="flex items-center justify-between gap-2">
                    <p.icon className="h-7 w-7 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 truncate rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">Live · {p.host}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">{p.tag}</p>
                  <ul className="mt-4 flex-1 space-y-2 text-sm">
                    {p.points.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{x}</li>)}
                  </ul>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary">Learn more <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="action" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="action" className="font-display text-3xl font-semibold sm:text-4xl">See it in action</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">Real screens from every app, on phone and computer.</p>
            <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 lg:gap-4">
              {SHOWCASES.map((s) => (
                <Link key={s.to} to={s.to} className="group w-[85%] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card hover:border-primary/50 sm:w-auto">
                  <img src={s.src} alt={s.alt} width={1600} height={1000} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
                  <div className="flex items-center justify-between gap-3 p-4">
                    <span className="min-w-0 truncate font-semibold">{s.name}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="together" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="together" className="font-display text-3xl font-semibold sm:text-4xl">Better together</h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {TOGETHER.map((f) => (
                <div key={f.t} className="flex gap-4 rounded-2xl border border-border bg-card p-5 sm:block">
                  <f.icon className="h-6 w-6 shrink-0 text-primary" aria-hidden />
                  <div><h3 className="font-semibold sm:mt-3">{f.t}</h3><p className="mt-1 text-sm text-muted-foreground">{f.d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="how" className="font-display text-3xl font-semibold sm:text-4xl">Set up in three steps</h2>
            <ol className="mt-8 grid gap-3 md:grid-cols-3 md:gap-4">
              {STEPS.map((s, i) => (
                <li key={s.t} className="flex gap-4 rounded-2xl border border-border bg-card p-5 md:block md:p-6">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
                  <div><h3 className="font-display text-lg font-semibold md:mt-4">{s.t}</h3><p className="mt-1 text-sm text-muted-foreground">{s.d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="who" className="border-t border-border/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-2">
            <div>
              <h2 id="who" className="font-display text-3xl font-semibold sm:text-4xl">Built for small businesses</h2>
              <div className="mt-8 space-y-5">
                {AUDIENCES.map((a) => (
                  <div key={a.t} className="flex gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10"><a.icon className="h-5 w-5 text-primary" aria-hidden /></span>
                    <div><h3 className="font-semibold">{a.t}</h3><p className="text-sm text-muted-foreground">{a.d}</p></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-primary/30 bg-card p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Example: a cleaning company</p>
              <ul className="mt-5 space-y-4 text-sm">
                <li className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span><span className="font-medium">hello@magnoliamaids.pro</span> answers quote requests with AI-suggested replies.</span></li>
                <li className="flex gap-3"><CalendarDays className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span>Customers book a <span className="font-medium">Standard</span> or <span className="font-medium">Deep clean</span> from one link.</span></li>
                <li className="flex gap-3"><HardDrive className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span>Checklists and contracts live in a shared <span className="font-medium">Team</span> folder.</span></li>
                <li className="flex gap-3"><Video className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span>Walkthrough calls with new clients, notes saved automatically.</span></li>
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="trust" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
            <div>
              <Shield className="h-8 w-8 text-primary" aria-hidden />
              <h2 id="trust" className="mt-4 font-display text-3xl font-semibold">Private and in your control</h2>
              <p className="mt-3 text-muted-foreground">Your brand, your domain, your data. No ads, and no AI acting without a review step.</p>
            </div>
            <ul className="grid gap-3 self-center sm:grid-cols-2">
              {TRUST.map((x) => <li key={x} className="flex items-center gap-3 text-sm"><Lock className="h-4 w-4 shrink-0 text-primary" aria-hidden />{x}</li>)}
            </ul>
          </div>
        </section>

        <section aria-labelledby="integrations" className="border-t border-border/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-14 sm:px-6 md:flex-row md:items-center md:py-20">
            <Plug className="h-10 w-10 shrink-0 text-primary" aria-hidden />
            <div className="flex-1">
              <h2 id="integrations" className="font-display text-2xl font-semibold sm:text-3xl">Connects to your tools</h2>
              <p className="mt-2 text-muted-foreground">Works with any domain provider, Gmail, Google/Apple/Outlook calendars and Mapbox — plus AI assistants through scoped keys.</p>
            </div>
            <Button asChild variant="outline" size="lg" className="h-12 self-start md:self-auto"><Link to="/integrations">See integrations <ArrowRight className="h-4 w-4" aria-hidden /></Link></Button>
          </div>
        </section>

        <Faq items={FAQ} />

        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
