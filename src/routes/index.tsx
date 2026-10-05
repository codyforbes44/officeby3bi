import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { ArrowRight, Briefcase, CalendarDays, Check, HardDrive, Lock, Mail, MapPin, Plug, Shield, Users, Video, Wrench } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import heroBg from "@/assets/hero-bg.jpg";
import mailShot from "@/assets/mail-showcase.jpg";
import calShot from "@/assets/calendar-showcase.jpg";
import driveShot from "@/assets/drive-showcase.jpg";
import meetShot from "@/assets/meet-showcase.jpg";
import mapsShot from "@/assets/maps-showcase.jpg";
import { DomainStart } from "@/components/landing/DomainStart";
import { CtaBand, Faq } from "@/components/landing/ProductPage";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { PRODUCTS, type ProductId } from "@/components/landing/products";

const currentHost = createIsomorphicFn().server(() => getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "").client(() => window.location.host);
const TITLE = "3ʙɪ — Your business, connected";
const DESC = "Mail, Calendar, Drive, Meets and Maps work together on your own domain — one private productivity suite for your business.";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (/^calendar\./i.test(currentHost())) throw redirect({ to: "/calendar" });
    if (/^drive\./i.test(currentHost())) throw redirect({ to: "/drive" });
    if (/^meet\./i.test(currentHost())) throw redirect({ to: "/products/meet" });
    if (/^maps\./i.test(currentHost())) throw redirect({ to: "/maps" });
  },
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE },
    { property: "og:description", content: DESC }, { property: "og:type", content: "website" },
    { property: "og:image", content: "https://3bi.io/og.jpg?v=11" }, { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" }, { name: "twitter:image", content: "https://3bi.io/og.jpg?v=11" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Home,
});

const shots: Record<ProductId, string> = { mail: mailShot, calendar: calShot, drive: driveShot, meet: meetShot, maps: mapsShot };
const workflow = [
  { icon: CalendarDays, title: "A customer books", detail: "Your availability, their time zone." },
  { icon: Video, title: "Meets joins in", detail: "A guest link appears automatically." },
  { icon: HardDrive, title: "Drive keeps the work", detail: "Recordings and shared files stay together." },
  { icon: MapPin, title: "Maps guides the way", detail: "Live-traffic directions for in-person visits." },
  { icon: Mail, title: "Mail closes the loop", detail: "Branded confirmations, notes and follow-up." },
];
const steps = [
  { title: "Create your account", detail: "Sign up with Google or email in seconds." },
  { title: "Connect your domain", detail: "Copy a few DNS records. Your domain never moves." },
  { title: "Open every app", detail: "Mail, book, share, meet and give directions from one account." },
];
const audiences = [
  { icon: Wrench, title: "Service businesses", detail: "Bookings, directions and customer conversations in one flow." },
  { icon: Briefcase, title: "Independent professionals", detail: "A professional address, booking page and secure client files." },
  { icon: Users, title: "Small teams", detail: "Shared work without enterprise complexity or scattered subscriptions." },
];
const businessFlow = [
  { icon: Mail, text: "A quote arrives at hello@magnoliamaids.pro." },
  { icon: CalendarDays, text: "The customer books a deep clean online." },
  { icon: MapPin, text: "The crew opens live directions from the booking." },
  { icon: HardDrive, text: "The checklist and photos stay in Drive." },
  { icon: Video, text: "A walkthrough call and notes remain attached to the work." },
];
const trust = ["Your domain stays where it is", "Keep existing Outlook or Google mail", "Mail and files stay private", "Email content is safely isolated", "AI changes require your review", "Installs on phone and desktop"];
const faq = [
  { q: "Do I need to move my domain?", a: "No. Your domain stays with your provider. You only add a few records." },
  { q: "Will my current email stop working?", a: "Not if you use a subdomain like inbox.yourbusiness.com — your existing Outlook or Google mail keeps working." },
  { q: "Do I have to use every app?", a: "No. One account opens Mail, Calendar, Drive, Meets and Maps — use whichever you need." },
  { q: "How do customers book with me?", a: "Create a booking page in Calendar, add meeting types and hours, then share the link." },
  { q: "How much can I store in Drive?", a: "There's no overall limit today; single files can be up to 5 GB." },
  { q: "Is Maps included?", a: "Yes. Maps is included with every account and powered by Mapbox, with business search and live-traffic directions." },
  { q: "Is Meets live?", a: "Yes. Guests join by link without creating an account, and recordings can save to Drive." },
];

function SuiteMosaic() {
  const [active, setActive] = useState<ProductId>("mail");
  const featured = PRODUCTS.find((product) => product.id === active);
  if (!featured) return null;
  return <div className="grid gap-3 md:grid-cols-12 md:gap-4">
    <article className="group relative overflow-hidden rounded-xl border border-primary/20 bg-card md:col-span-8 md:row-span-2">
      <img src={shots[active]} alt={`${featured.name} product interface`} width={1600} height={1000} className="aspect-[16/10] w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.01] group-hover:opacity-100 motion-reduce:transition-none" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-card via-card/90 to-transparent p-5 pt-16 sm:p-7 sm:pt-24">
        <div className="flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase text-primary">Live at {featured.host}</p><h3 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{featured.name}</h3><p className="mt-1 max-w-lg text-sm text-muted-foreground">{featured.points[0]}</p></div><Button asChild size="icon" aria-label={`Explore ${featured.name}`}><Link to={featured.to}><ArrowRight /></Link></Button></div>
      </div>
    </article>
    <div className="grid grid-cols-2 gap-3 md:col-span-4 md:grid-cols-1 md:gap-4">
      {PRODUCTS.filter((product) => product.id !== active).map((product) => <Button key={product.id} variant="outline" onClick={() => setActive(product.id)} className="group h-auto min-h-24 justify-start border-primary/15 bg-card p-4 text-left hover:border-primary/50 hover:bg-primary/5 md:min-h-0">
        <span className="flex w-full items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><product.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate font-display text-sm font-semibold">{product.short}</span><span className="mt-1 hidden text-xs font-normal text-muted-foreground sm:block">{product.tag}</span></span><ArrowRight className="ml-auto hidden h-4 w-4 text-primary sm:block" /></span>
      </Button>)}
    </div>
  </div>;
}

function Home() {
  return <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
    <SiteHeader />
    <main>
      <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden border-b border-primary/15">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="hero-pulse-image absolute inset-0 bg-cover bg-[position:65%_center] opacity-45" style={{ backgroundImage: `url(${heroBg})` }} /><div className="absolute inset-0 bg-gradient-to-b from-background/15 via-background/65 to-background" /><div className="absolute inset-0 bg-gradient-to-r from-background via-background/75 to-transparent" /><div className="home-signal absolute inset-0" /></div>
        <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-center px-4 pb-20 pt-12 sm:px-6 md:pb-24 md:pt-20">
          <p className="font-display text-[clamp(4.5rem,18vw,11rem)] font-bold leading-[0.78] text-primary">3ʙɪ</p>
          <h1 className="mt-8 max-w-4xl text-balance font-display text-4xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl">Your business, <span className="home-gradient-text">working as one.</span></h1>
          <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-xl">Mail, Calendar, Drive, Meets and Maps connect around your own domain—so every customer conversation, booking, file, call and destination stays in one flow.</p>
          <div className="mt-8 max-w-xl"><DomainStart id="hero-domain" /></div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> Free to start</span><span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> No domain transfer</span><span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> Install on any device</span></div>
          <a href="#suite" className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs text-muted-foreground transition-colors hover:text-primary">Explore the suite ↓</a>
        </div>
      </section>

      <section id="suite" aria-labelledby="suite-heading" className="border-b border-primary/10 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6"><p className="text-xs font-semibold uppercase text-primary">Five apps · one account</p><div className="mt-3 grid gap-4 md:grid-cols-[1fr_0.8fr] md:items-end"><h2 id="suite-heading" className="text-balance font-display text-3xl font-bold sm:text-5xl">One workspace. Every part of the day.</h2><p className="text-sm leading-6 text-muted-foreground md:text-base">Use one app or all five. They share one account and hand work to each other without forcing you into five subscriptions.</p></div><div className="mt-10"><SuiteMosaic /></div></div>
      </section>

      <section aria-labelledby="flow-heading" className="border-b border-primary/10 bg-sidebar py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6"><p className="text-xs font-semibold uppercase text-primary">A connected day</p><h2 id="flow-heading" className="mt-3 max-w-3xl text-balance font-display text-3xl font-bold sm:text-5xl">Work moves. You stay focused.</h2><div className="relative mt-10 grid gap-3 md:grid-cols-5"><div aria-hidden className="absolute left-[10%] right-[10%] top-6 hidden h-px bg-primary/30 md:block" />{workflow.map((item, index) => <article key={item.title} className="relative flex gap-4 rounded-lg border border-primary/15 bg-card p-4 md:block md:border-0 md:bg-transparent md:p-0"><span className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full border border-primary/30 bg-background text-primary"><item.icon className="h-5 w-5" /></span><div><p className="text-[10px] font-semibold text-primary">0{index + 1}</p><h3 className="mt-1 font-display text-sm font-semibold">{item.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{item.detail}</p></div></article>)}</div><div className="mt-10 flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between"><p className="max-w-2xl text-sm text-muted-foreground"><strong className="text-foreground">AI stays under your control.</strong> Summaries, replies and mailbox organization wait for your approval. External AI tools currently connect to Mail only.</p><Button asChild variant="outline"><Link to="/integrations">Explore integrations <ArrowRight /></Link></Button></div></div>
      </section>

      <section aria-labelledby="screens-heading" className="border-b border-primary/10 py-16 sm:py-24"><div className="mx-auto max-w-6xl px-4 sm:px-6"><p className="text-xs font-semibold uppercase text-primary">The real product</p><h2 id="screens-heading" className="mt-3 font-display text-3xl font-bold sm:text-5xl">Built for phone and computer.</h2><div className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0"><Link to="/products/mail" className="group w-[88%] shrink-0 snap-start overflow-hidden rounded-xl border border-primary/15 bg-card sm:w-auto sm:row-span-2"><img src={mailShot} alt="3ʙɪ Mail inbox with aliases and AI summary" className="h-full min-h-80 w-full object-cover transition duration-500 group-hover:scale-[1.01] motion-reduce:transition-none" /><span className="sr-only">Explore 3ʙɪ Mail</span></Link>{[calShot,driveShot,meetShot,mapsShot].map((src,index) => { const product = PRODUCTS[index+1]; if (!product) return null; return <Link key={product.id} to={product.to} className="group w-[88%] shrink-0 snap-start overflow-hidden rounded-xl border border-primary/15 bg-card sm:w-auto"><img src={src} alt={`${product.name} interface`} className="aspect-[16/7] w-full object-cover transition duration-500 group-hover:scale-[1.01] motion-reduce:transition-none" /><div className="flex items-center justify-between p-4"><span className="font-display font-semibold">{product.name}</span><ArrowRight className="h-4 w-4 text-primary" /></div></Link>;})}</div></div></section>

      <section aria-labelledby="setup-heading" className="border-b border-primary/10 bg-sidebar py-16 sm:py-24"><div className="mx-auto max-w-6xl px-4 sm:px-6"><div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]"><div><p className="text-xs font-semibold uppercase text-primary">Simple by design</p><h2 id="setup-heading" className="mt-3 font-display text-3xl font-bold sm:text-5xl">From domain to done in three steps.</h2><p className="mt-4 text-muted-foreground">Keep your domain where it is. Keep using the apps you need. Start without a card.</p></div><ol className="divide-y divide-primary/15 border-y border-primary/15">{steps.map((step,index) => <li key={step.title} className="grid grid-cols-[auto_1fr] gap-4 py-5"><span className="font-display text-2xl font-bold text-primary">0{index+1}</span><div><h3 className="font-display font-semibold">{step.title}</h3><p className="mt-1 text-sm text-muted-foreground">{step.detail}</p></div></li>)}</ol></div></div></section>

      <section aria-labelledby="business-heading" className="border-b border-primary/10 py-16 sm:py-24"><div className="mx-auto max-w-6xl px-4 sm:px-6"><div className="grid gap-10 lg:grid-cols-2"><div><p className="text-xs font-semibold uppercase text-primary">Made for real work</p><h2 id="business-heading" className="mt-3 font-display text-3xl font-bold sm:text-5xl">Small-business power without enterprise weight.</h2><div className="mt-8 space-y-6">{audiences.map((audience) => <div key={audience.title} className="flex gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><audience.icon className="h-5 w-5" /></span><div><h3 className="font-semibold">{audience.title}</h3><p className="mt-1 text-sm text-muted-foreground">{audience.detail}</p></div></div>)}</div></div><div className="rounded-xl border border-primary/20 bg-card p-5 sm:p-7"><p className="text-xs font-semibold uppercase text-primary">One day at Magnolia Maids</p><div className="mt-6 space-y-5">{businessFlow.map((item) => <div key={item.text} className="flex gap-3"><item.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><p className="text-sm">{item.text}</p></div>)}</div></div></div></div></section>

      <section aria-labelledby="trust-heading" className="border-b border-primary/10 bg-sidebar py-16 sm:py-24"><div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[0.75fr_1.25fr]"><div><Shield className="h-8 w-8 text-primary" /><h2 id="trust-heading" className="mt-4 font-display text-3xl font-bold sm:text-4xl">Your business stays yours.</h2><p className="mt-3 text-muted-foreground">Your brand, domain and data. No ads. No hidden AI actions.</p></div><ul className="grid gap-3 self-center sm:grid-cols-2">{trust.map((item) => <li key={item} className="flex items-center gap-3 rounded-md border border-primary/15 bg-card p-3 text-sm"><Lock className="h-4 w-4 shrink-0 text-primary" />{item}</li>)}</ul></div></section>

      <section aria-labelledby="integrations-heading" className="border-b border-primary/10 py-16 sm:py-20"><div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary"><Plug className="h-6 w-6" /></span><div className="flex-1"><p className="text-xs font-semibold uppercase text-primary">Integrations</p><h2 id="integrations-heading" className="mt-2 font-display text-2xl font-bold sm:text-4xl">Keep the tools that already work.</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Connect any domain provider, Gmail, Google, Apple and Outlook calendars, Mapbox and scoped AI access.</p></div><Button asChild size="lg"><Link to="/integrations">See integrations <ArrowRight /></Link></Button></div></section>

      <Faq items={faq} />
      <CtaBand />
    </main>
    <SiteFooter />
  </div>;
}
