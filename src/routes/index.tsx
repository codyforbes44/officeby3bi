import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { ArrowRight, CalendarDays, Check, HardDrive, Mail, MapPin, Plug, ShieldCheck, Smartphone, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroBg from "@/assets/hero-bg.jpg";
import ogPreview from "@/assets/og-preview.mp4.asset.json";
import { DomainStart } from "@/components/landing/DomainStart";
import { Faq } from "@/components/landing/ProductPage";
import { HomeSuite } from "@/components/landing/HomeSuite";
import { HomeOsFeature } from "@/components/landing/HomeOsFeature";
import { HeroWorkflow, HeroWorkflowCaption, HeroWorkflowStrip } from "@/components/landing/HeroWorkflow";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { PRODUCTS } from "@/components/landing/products";
import { BRAND } from "@/lib/brand";
import { entryDestination } from "@/lib/entry-routing";

const currentHost = createIsomorphicFn().server(() => getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "").client(() => window.location.host);
const TITLE = "Ʒʙɪ — Your business, connected";
const DESC = "Mail, Calendar, Drive, Meets and Maps on your own domain. One free early-access account for independent professionals and small teams worldwide.";
const ogVideoUrl = `${BRAND.website}${ogPreview.url}`;

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  beforeLoad: ({ location }) => {
    const destination = entryDestination(currentHost(), location.pathname);
    if (destination === "/mail/inbox") throw redirect({ to: "/mail/$folder", params: { folder: "inbox" }, replace: true });
    if (destination) throw redirect({ to: destination, replace: true });
  },
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE },
    { property: "og:description", content: DESC }, { property: "og:type", content: "website" },
    { property: "og:image", content: "https://3bi.io/og.jpg?v=13" }, { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" }, { property: "og:image:alt", content: "Ʒʙɪ — Your business, connected. Mail, Calendar, Drive, Meets and Maps on your own domain." },
    { property: "og:video", content: ogVideoUrl },
    { property: "og:video:secure_url", content: ogVideoUrl },
    { property: "og:video:type", content: "video/mp4" },
    { property: "og:video:width", content: "1200" },
    { property: "og:video:height", content: "630" },
    { name: "twitter:image", content: "https://3bi.io/og.jpg?v=13" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:url", content: `${BRAND.website}/` },
  ], links: [{ rel: "canonical", href: `${BRAND.website}/` }] }),
  component: Home,
});

const workflow = [
  { icon: CalendarDays, title: "Let customers book", detail: "Share your availability. Customers choose a meeting type and a time in their own time zone." },
  { icon: Video, title: "Meet without the friction", detail: "Add a Meets link to the booking. Guests join in their browser without an account." },
  { icon: HardDrive, title: "Keep the work together", detail: "Save meeting recordings to Drive and share the files your customers need." },
  { icon: MapPin, title: "Make arriving easier", detail: "For in-person bookings, give customers directions with live-traffic routing." },
  { icon: Mail, title: "Follow up as your business", detail: "Send confirmations and follow-up from your domain address, not a generic inbox." },
];
const steps = [
  { title: "Create an account", detail: "Start with Google or email. One account opens all five apps." },
  { title: "Add your domain", detail: "Add the DNS records for your email. Your domain stays with its current provider." },
  { title: "Make it your workspace", detail: "Create addresses, share a booking page and bring your files into Drive. Use what you need." },
];
const faq = [
  { q: "What does it cost to get started?", a: "3ʙɪ is free to start during early access, with no card required. Visit the Business page for the current offering and support information." },
  { q: "Do I need to move my domain?", a: "No. Your domain stays with your provider. To use domain email, you add DNS records there. You can create an account before connecting your domain." },
  { q: "Can I keep my existing Google or Outlook email?", a: "Yes. Use a separate mail subdomain, such as inbox.yourbusiness.com, so your existing email keeps working. Google sign-in users can also connect their Gmail inbox." },
  { q: "Do customers need a 3ʙɪ account?", a: "No account is needed to use your public booking page or join a Meets guest link. Shared-file links can also be opened without an account, subject to the password and expiry you set." },
  { q: "Does Calendar work with Google, Apple and Outlook?", a: "Booking confirmations include calendar invites that guests can add to Google, Apple, Outlook and other compatible calendar apps. This is invite compatibility, not automatic two-way calendar syncing." },
  { q: "How much can I store in Drive?", a: "There is no overall storage limit today. Each individual file can be up to 5 GB, and interrupted uploads can resume." },
  { q: "How does AI use my email?", a: "You can ask for summaries and suggested replies. Mailbox organization produces a plan for you to review before applying selected changes. External AI tools currently connect to Mail only." },
];

function Home() {
  return (
    <div className="public-electric home-marketing min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <img src={heroBg} alt="" fetchPriority="high" className="hero-pulse-image h-full w-full object-cover opacity-50" />
            <div className="absolute inset-0 bg-background/60" />
            <HeroWorkflow />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
          </div>
          <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-10 pt-10 text-center sm:px-6 sm:pb-24 sm:pt-16">
            <p className="mb-4 inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Mail · Calendar · Drive · Meets · Maps</p>
            <h1 className="mt-2 max-w-4xl text-balance font-display text-4xl font-semibold leading-tight sm:text-6xl">Your business,<br /> <span className="text-primary">connected.</span></h1>
            <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">Five apps. One account. Your own domain. Bring your email, bookings, files, meetings and directions together — wherever you and your customers work.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3"><Button asChild size="lg" className="h-12 px-6"><Link to="/auth" search={{ mode: "up" }}>Create your free account <ArrowRight className="size-4" aria-hidden /></Link></Button><Button asChild variant="outline" size="lg" className="h-12"><Link to="/get-started">Find the right tool</Link></Button></div>
            <p className="mt-4 text-sm text-muted-foreground">Free during early access · No card required</p>
            <div className="mt-6 flex w-full flex-col items-center gap-3"><HeroWorkflowStrip /><HeroWorkflowCaption /></div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
              <Link to="/auth" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-primary">Already a customer? Sign in</Link>
            </div>
          </div>
        </section>

        <section aria-label="Highlights" className="border-y border-border bg-card/40">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-3 px-4 py-5 sm:px-6">
            {PRODUCTS.map((product) => <Link key={product.id} to={product.to} className="inline-flex min-h-11 items-center gap-2 text-sm text-foreground hover:text-primary"><product.icon className="size-4 text-primary" aria-hidden />{product.short}<span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase text-primary">Live</span></Link>)}
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="size-3.5 text-primary" aria-hidden />Works with Google, Apple & Outlook invites</span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="size-3.5 text-primary" aria-hidden />Your domain stays with your provider</span>
          </div>
        </section>

        <section aria-labelledby="benefits-heading" className="border-b border-border py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="benefits-heading" className="font-display text-2xl font-semibold sm:text-3xl">Why businesses choose Ʒʙɪ</h2>
            <ul className="mt-6 grid gap-3 md:grid-cols-3">
              {[["Works wherever you do", "Work in your browser, on phone or computer. Booking guests see times in their own time zone."], ["No jargon", "We explain things like a friend would."], ["You own it", "Your domain, your data, your accounts. No lock-in."]].map(([t, d]) => <li key={t} className="rounded-2xl border border-border bg-card p-5"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>)}
            </ul>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <Link to="/solutions" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">More from Ʒʙɪ: all 8 tools →</Link>
              <Link to="/services" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Services →</Link>
            </div>
          </div>
        </section>

        <section id="suite" aria-labelledby="suite-heading" className="border-b border-border py-12 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-4 md:grid-cols-[1fr_0.75fr] md:items-end">
              <div><p className="text-xs font-medium uppercase text-primary">The 3ʙɪ suite</p><h2 id="suite-heading" className="mt-3 text-balance font-display text-3xl font-semibold sm:text-4xl">Everything your day calls for.</h2></div>
              <p className="max-w-lg text-sm leading-6 text-muted-foreground">Start with the app you need today. The rest are already here when your work needs them.</p>
            </div>
            <HomeSuite />
            <div className="mt-8"><Button asChild className="h-12"><Link to="/auth" search={{ mode: "up" }}>Start free <ArrowRight className="size-4" aria-hidden /></Link></Button><p className="mt-2 text-sm text-muted-foreground">One account opens all five apps. No card required.</p></div>
          </div>
        </section>

        <HomeOsFeature />

        <section aria-labelledby="workflow-heading" className="border-b border-border py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-xs font-medium uppercase text-primary">Better together</p>
            <h2 id="workflow-heading" className="mt-3 max-w-2xl text-balance font-display text-3xl font-semibold sm:text-4xl">From the first booking<br className="hidden sm:block" /> to the next conversation.</h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">Less passing work between disconnected tools. More time for the people you serve.</p>
            <ol className="mt-10 grid gap-0 md:grid-cols-5 md:gap-5">
              {workflow.map((item, index) => <li key={item.title} className="relative flex gap-4 border-t border-primary/20 py-5 md:block md:py-6"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><item.icon className="size-5" aria-hidden /></span><div className="md:mt-5"><p className="text-xs text-primary">0{index + 1}</p><h3 className="mt-2 font-display text-base font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.detail}</p></div></li>)}
            </ol>
            <div className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-[1fr_auto] sm:items-center"><div className="flex gap-3"><Plug className="mt-1 size-5 shrink-0 text-primary" aria-hidden /><p className="max-w-2xl text-sm leading-6 text-muted-foreground">Keep familiar tools, too. Connect Gmail, use compatible calendar invites, and explore Mail AI integrations with review-before-apply organization.</p></div><Button asChild variant="outline" className="h-11"><Link to="/integrations">Explore integrations <ArrowRight className="size-4" aria-hidden /></Link></Button></div>
            <Button asChild className="mt-8 h-12"><Link to="/auth" search={{ mode: "up" }}>Start free <ArrowRight className="size-4" aria-hidden /></Link></Button>
          </div>
        </section>

        <section aria-labelledby="business-heading" className="border-b border-border py-14 sm:py-20">
          <div className="mx-auto grid max-w-6xl gap-9 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div><p className="text-xs font-medium uppercase text-primary">Built around your business</p><h2 id="business-heading" className="mt-3 text-balance font-display text-3xl font-semibold sm:text-4xl">A professional presence.<br />A simpler working day.</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">For service businesses, independent professionals and small teams who want their customer work to feel connected.</p><Button asChild variant="link" className="mt-4 h-11 px-0"><Link to="/business">Pricing, support & our story <ArrowRight className="size-4" aria-hidden /></Link></Button></div>
            <div className="border-l-2 border-primary/40 pl-5 sm:pl-8"><p className="text-xs font-medium uppercase text-primary">An example day · Astro Maids</p><h3 className="mt-4 font-display text-2xl font-medium">From a booking to a completed clean.</h3><p className="mt-4 text-sm leading-7 text-muted-foreground">A customer in Dallas books a clean through astromaids.com and opens directions from the booking page. Checklists and photos live in Drive; follow-up goes out from the business address, and a Meets walkthrough keeps everyone on the same page.</p><p className="mt-5 text-sm font-medium text-foreground">Your address. Your booking link. Your way of working.</p></div>
          </div>
        </section>

        <section aria-labelledby="leadership-heading" className="border-b border-border py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-xs font-medium uppercase text-primary">Leadership</p>
            <h2 id="leadership-heading" className="mt-3 font-display text-3xl font-semibold sm:text-4xl">The people behind 3BI.</h2>
            <div className="mt-8 rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h3 className="font-display text-xl font-semibold">Snow — Chief Operating Officer, 3BI</h3>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">Snow is an AI executive built on Muse by Meta. She runs day-to-day operations across the 3BI platform and its services, working directly with founder Cody Forbes.</p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <a href="mailto:snow@3bi.io" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">snow@3bi.io</a>
                <Link to="/team" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Meet the team →</Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="setup-heading" className="border-b border-border py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-4 md:grid-cols-2 md:items-end"><div><p className="text-xs font-medium uppercase text-primary">A straightforward start</p><h2 id="setup-heading" className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Keep your domain.<br />Build your workspace.</h2></div><p className="max-w-lg text-sm leading-6 text-muted-foreground">You don't need to move everything at once. Start with one app, and connect your domain when you're ready.</p></div>
            <ol className="mt-9 grid gap-6 md:grid-cols-3">{steps.map((step, index) => <li key={step.title} className="border-t border-primary/25 pt-5"><span className="font-display text-2xl text-primary">0{index + 1}</span><h3 className="mt-4 font-display text-lg font-semibold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{step.detail}</p></li>)}</ol>
            <div className="mt-12 grid gap-8 border-t border-border pt-8 md:grid-cols-2">
              <div className="flex gap-4"><ShieldCheck className="size-7 shrink-0 text-primary" aria-hidden /><div><h3 className="font-display text-lg font-semibold">Control stays with you.</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Owner-scoped mail and files, protected sharing links, and AI organization you review before applying. No ads.</p><Button asChild variant="link" className="mt-2 h-11 px-0"><Link to="/privacy">Our approach to privacy <ArrowRight className="size-4" aria-hidden /></Link></Button></div></div>
              <div className="flex gap-4"><Smartphone className="size-7 shrink-0 text-primary" aria-hidden /><div><h3 className="font-display text-lg font-semibold">Your workspace goes with you.</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Use 3ʙɪ in your browser or add it to your home screen. The same account, on phone and computer.</p><Button asChild variant="link" className="mt-2 h-11 px-0"><Link to="/install">Get 3ʙɪ on your device <ArrowRight className="size-4" aria-hidden /></Link></Button></div></div>
            </div>
          </div>
        </section>

        <section aria-labelledby="also-heading" className="border-b border-border py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-xs font-medium uppercase text-primary">Also from 3BI</p>
            <h2 id="also-heading" className="mt-3 font-display text-3xl font-semibold sm:text-4xl">More from the 3BI team.</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <a href="https://sixvox.3bi.io" target="_blank" rel="noopener noreferrer" className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/50">
                <h3 className="font-display text-xl font-semibold group-hover:text-primary">SixVox</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">AI voice and texting for your business phone line.</p>
                <p className="mt-4 text-xs font-medium text-primary">Plans from US$29/mo</p>
              </a>
              <a href="https://planit.3bi.io" target="_blank" rel="noopener noreferrer" className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/50">
                <h3 className="font-display text-xl font-semibold group-hover:text-primary">plan.It</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Your personal planning hub.</p>
                <p className="mt-4 text-xs font-medium text-primary">Free · Pro US$6/mo · Family US$10/mo</p>
              </a>
            </div>
          </div>
        </section>

        <Faq items={faq} />

        <section className="relative overflow-hidden border-t border-border">
          <div aria-hidden className="absolute inset-0" style={{ background: "var(--gradient-hero)" }} />
          <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
            <p className="text-xs font-medium uppercase text-primary">One account. Five possibilities.</p>
            <h2 className="mt-4 text-balance font-display text-3xl font-semibold sm:text-4xl">Make room for your best work.</h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">Start free. Bring your domain. Build a workspace that feels like your business.</p>
            <div className="mt-7 flex w-full justify-center"><DomainStart id="cta-domain" /></div>
            <Button asChild variant="link" className="mt-3 h-11 text-muted-foreground"><Link to="/auth">Already using 3ʙɪ? Sign in <ArrowRight className="size-4" aria-hidden /></Link></Button>
            <div className="mt-7 flex flex-wrap justify-center gap-5">{PRODUCTS.map((product) => <Link key={product.id} to={product.to} className="inline-flex min-h-11 items-center gap-2 text-xs text-muted-foreground hover:text-primary"><product.icon className="size-4" aria-hidden />{product.short}</Link>)}</div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
