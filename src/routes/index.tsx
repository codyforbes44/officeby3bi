import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import {
  ArrowRight, Bell, Briefcase, CalendarDays, Check, Download, FileText, Folder, Globe, HardDrive,
  Inbox, Lock, Mail, Paperclip, Plug, Shield, Sparkles, Users, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DomainStart } from "@/components/landing/DomainStart";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";

const currentHost = createIsomorphicFn()
  .server(() => getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "")
  .client(() => window.location.host);

const TITLE = "3ʙɪ — Mail, Calendar & Drive on your own domain";
const DESC = "The 3ʙɪ productivity suite: business email, online booking and private file storage, all on the domain you already own.";

export const Route = createFileRoute("/")({
  // calendar.* / drive.* hosts open their app instead of the suite homepage.
  beforeLoad: () => {
    if (/^calendar\./i.test(currentHost())) throw redirect({ to: "/calendar" });
    if (/^drive\./i.test(currentHost())) throw redirect({ to: "/drive" });
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://3bi.io/og.jpg" },
      { name: "twitter:image", content: "https://3bi.io/og.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const APPS = [
  {
    id: "mail", icon: Mail, name: "3ʙɪ Mail", tag: "Email on your domain", url: "https://inbox.3bi.io",
    points: ["hello@, sales@ and aliases on every domain you own", "AI summaries, suggested replies and Muse organizing", "Spam control, one-click unsubscribe, live alerts"],
  },
  {
    id: "calendar", icon: CalendarDays, name: "3ʙɪ Calendar", tag: "Calendar & bookings", url: "https://calendar.3bi.io",
    points: ["Month, week, day and agenda views with repeats", "Public booking pages with multiple meeting types", "Confirmations and reminders sent from your address"],
  },
  {
    id: "drive", icon: HardDrive, name: "3ʙɪ Drive", tag: "Private file storage", url: "https://drive.3bi.io",
    points: ["Folders, previews for photos, PDFs and Office files", "Share with teammates or by password-protected link", "Files up to 5 GB, resumable uploads"],
  },
];

const TOGETHER = [
  { icon: CalendarDays, t: "Bookings land in your inbox", d: "Every new or cancelled booking arrives as a notice in 3ʙɪ Mail." },
  { icon: Mail, t: "Invites from your own address", d: "Guests get confirmations with calendar invites from hello@yourbusiness." },
  { icon: Paperclip, t: "Attach from Drive", d: "Add any Drive file to an email, or save received attachments to Drive." },
  { icon: Sparkles, t: "AI that asks first", d: "Summaries, replies and mailbox cleanup — nothing changes until you approve." },
];

const STEPS = [
  { t: "Create your account", d: "Sign up with Google or email in seconds." },
  { t: "Connect your domain", d: "We show the exact DNS records with copy buttons. No domain transfer." },
  { t: "Use all three apps", d: "Send mail, open a booking page and store files — right away." },
];

const AUDIENCES = [
  { icon: Wrench, t: "Service businesses", d: "Cleaners, salons, trades and studios taking bookings online." },
  { icon: Briefcase, t: "Freelancers & consultants", d: "A professional address, a booking link and a place for client files." },
  { icon: Users, t: "Small teams", d: "Shared folders and addresses without enterprise complexity." },
];

const TRUST = [
  "Your domain stays where it is",
  "Keep existing Outlook or Google mail",
  "Mail and files visible only to you",
  "Email content shown safely isolated",
  "AI changes only after your review",
  "Installs on phone and desktop",
];

const FAQ = [
  { q: "Do I need to move my domain?", a: "No. Your domain stays with your provider (GoDaddy, Cloudflare, Namecheap…). You only add a few records." },
  { q: "Will my current email stop working?", a: "Not if you use a subdomain like inbox.yourbusiness.com — your existing Outlook or Google mail keeps working untouched." },
  { q: "Do I have to use all three apps?", a: "No. One account opens Mail, Calendar and Drive — use whichever you need." },
  { q: "How do customers book with me?", a: "Create a booking page in Calendar, add meeting types and your hours, then share the link. Guests pick a time in their own time zone." },
  { q: "How much can I store in Drive?", a: "There's no overall limit today; single files can be up to 5 GB." },
  { q: "Can I still read my Gmail?", a: "Yes. If you sign in with Google you can connect Gmail and read it next to your domain mail." },
];

function Home() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> The 3ʙɪ productivity suite
              </p>
              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Your business, on <span className="text-primary">your own</span> domain.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                Email, calendar bookings and file storage in one private suite — at addresses like hello@yourbusiness.com, with AI that helps but never acts without you.
              </p>
              <div className="mt-8"><DomainStart id="hero-domain" /></div>
              <p className="mt-3 text-sm text-muted-foreground">Free to start · No domain transfer · Works with any domain provider</p>
            </div>
            <SuiteMock />
          </div>
        </section>

        {/* Suite */}
        <section aria-labelledby="suite" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <h2 id="suite" className="font-display text-3xl font-semibold sm:text-4xl">Three apps. One account.</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">Everything a small business needs to talk to customers, take bookings and keep files — without stitching together five subscriptions.</p>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {APPS.map((a) => (
                <article key={a.id} id={a.id} className="flex scroll-mt-24 flex-col rounded-2xl border border-border bg-card p-6">
                  <a.icon className="h-7 w-7 text-primary" aria-hidden />
                  <h3 className="mt-4 font-display text-xl font-semibold">{a.name}</h3>
                  <p className="text-sm text-muted-foreground">{a.tag}</p>
                  <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                    {a.points.map((p) => (
                      <li key={p} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{p}</li>
                    ))}
                  </ul>
                  <a href={a.url} className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    {a.url.replace("https://", "")} <ArrowRight className="h-4 w-4" aria-hidden />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Better together */}
        <section aria-labelledby="together" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <h2 id="together" className="font-display text-3xl font-semibold sm:text-4xl">Better together</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TOGETHER.map((f) => (
                <div key={f.t} className="rounded-2xl border border-border bg-card p-5">
                  <f.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{f.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Steps */}
        <section aria-labelledby="how" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <h2 id="how" className="font-display text-3xl font-semibold sm:text-4xl">Set up in three steps</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.t} className="rounded-2xl border border-border bg-card p-6">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{s.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Audiences */}
        <section aria-labelledby="who" className="border-t border-border/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-2">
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
            <div className="rounded-2xl border border-primary/30 bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Example: a cleaning company</p>
              <ul className="mt-5 space-y-4 text-sm">
                <li className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span><span className="font-medium">hello@magnoliamaids.pro</span> answers quote requests, with AI-suggested replies.</span></li>
                <li className="flex gap-3"><CalendarDays className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span>Customers book a <span className="font-medium">Standard clean</span> or <span className="font-medium">Deep clean</span> from one booking link.</span></li>
                <li className="flex gap-3"><HardDrive className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span>Checklists and contracts live in a shared <span className="font-medium">Team</span> folder.</span></li>
                <li className="flex gap-3"><Bell className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span>Reminders go out the day before — automatically.</span></li>
              </ul>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section aria-labelledby="trust" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-20">
            <div>
              <Shield className="h-8 w-8 text-primary" aria-hidden />
              <h2 id="trust" className="mt-4 font-display text-3xl font-semibold">Private and in your control</h2>
              <p className="mt-3 text-muted-foreground">Your brand, your domain, your data. No ads, and no AI acting on your behalf without a review step.</p>
            </div>
            <ul className="grid gap-3 self-center sm:grid-cols-2">
              {TRUST.map((x) => (
                <li key={x} className="flex items-center gap-3 text-sm"><Lock className="h-4 w-4 shrink-0 text-primary" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Integrations */}
        <section aria-labelledby="integrations" className="border-t border-border/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:py-20">
            <Plug className="h-10 w-10 shrink-0 text-primary" aria-hidden />
            <div className="flex-1">
              <h2 id="integrations" className="font-display text-2xl font-semibold sm:text-3xl">Connects to your tools</h2>
              <p className="mt-2 text-muted-foreground">An MCP server lets developers and AI assistants work with your mail using scoped keys, and Meta Muse can organize your mailbox.</p>
            </div>
            <Button asChild variant="outline"><Link to="/integrations">See integrations <ArrowRight className="h-4 w-4" aria-hidden /></Link></Button>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="border-t border-border/60">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-20">
            <h2 id="faq" className="font-display text-3xl font-semibold">Questions</h2>
            <Accordion type="single" collapsible className="mt-6">
              {FAQ.map((f) => (
                <AccordionItem key={f.q} value={f.q}>
                  <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-border/60">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6 md:py-24">
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">Start with <span className="text-primary">your domain</span>.</h2>
            <p className="mt-3 text-muted-foreground">Mail, Calendar and Drive — ready in minutes.</p>
            <div className="mt-8 flex w-full justify-center"><DomainStart id="footer-domain" /></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function SuiteMock() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const files = [
    { icon: Folder, n: "Team" },
    { icon: FileText, n: "Contract.pdf" },
    { icon: FileText, n: "Checklist.docx" },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md pb-10 lg:max-w-none">
      <div className="rounded-2xl border border-border bg-card shadow-[var(--shadow-glow)]">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Inbox className="h-4 w-4 text-primary" />
          <span className="font-display font-semibold">Inbox</span>
          <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">2</span>
        </div>
        {[
          { f: "Sarah Chen", s: "Quote for weekly office cleaning", u: true },
          { f: "3ʙɪ Calendar", s: "New booking: Deep clean · Sat 10:00", u: true },
          { f: "Marcus Lee", s: "Re: Saturday booking" },
        ].map((r) => (
          <div key={r.s} className="border-b border-border px-4 py-2.5 text-sm last:border-0">
            <div className="flex items-center gap-2">
              {r.u && <span className="h-2 w-2 rounded-full bg-primary" />}
              <span className={r.u ? "font-semibold" : "text-muted-foreground"}>{r.f}</span>
            </div>
            <div className="truncate">{r.s}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold"><CalendarDays className="h-3.5 w-3.5 text-primary" />This week</div>
          <div className="mt-2 grid grid-cols-5 gap-1">
            {days.map((d, i) => (
              <div key={d} className="text-center">
                <div className="text-[10px] text-muted-foreground">{d}</div>
                <div className="mt-1 h-12 rounded bg-accent">
                  {i % 2 === 0 && <div className="mx-0.5 mt-2 h-4 rounded bg-primary/70" />}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold"><HardDrive className="h-3.5 w-3.5 text-primary" />Drive</div>
          <ul className="mt-2 space-y-1.5">
            {files.map((f) => (
              <li key={f.n} className="flex items-center gap-1.5 truncate text-xs"><f.icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />{f.n}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="absolute -bottom-2 right-2 w-60 rounded-xl border border-primary/40 bg-card p-3 shadow-xl sm:-right-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI summary</div>
        <p className="mt-1.5 text-xs text-muted-foreground">Sarah wants a quote by <span className="text-foreground">Friday</span>. Suggested reply ready.</p>
      </div>
    </div>
  );
}

// Unused icon guard (kept list explicit above)
void Globe; void Download;
