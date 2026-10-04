import logoIcon from "@/assets/logo-icon.png";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AtSign, Bell, Download, Globe, Inbox, Paperclip, Shield, Sparkles, Mail, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DomainStart } from "@/components/landing/DomainStart";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "3ʙɪ Mail — email on your own domain" },
      { name: "description", content: "Send and receive email on your own domain, with AI summaries and replies. Set up in minutes." },
      { property: "og:title", content: "3ʙɪ Mail — email on your own domain" },
      { property: "og:description", content: "Send and receive email on your own domain, with AI summaries and replies. Set up in minutes." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://inbox.3bi.io/og.jpg" },
      { name: "twitter:image", content: "https://inbox.3bi.io/og.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const STEPS = [
  { t: "Create your account", d: "Sign up with Google or email. Takes seconds." },
  { t: "Add your domain", d: "We show the exact DNS records — copy them to your domain provider." },
  { t: "Create addresses", d: "hello@, you@, sales@ — send and receive right away." },
];

const FEATURES = [
  { icon: Globe, t: "Many domains, one inbox", d: "Every address on every domain you own, with unread counts per address." },
  { icon: AtSign, t: "Aliases", d: "Extra addresses that deliver to an existing inbox — and reply from them." },
  { icon: Sparkles, t: "AI summaries & replies", d: "Key details, deadlines and a suggested reply for any email." },
  { icon: Paperclip, t: "Attachments", d: "Send and receive files, stored privately to your account." },
  { icon: Bell, t: "Instant alerts", d: "New mail appears live, with notifications and badges." },
  { icon: Mail, t: "Gmail side-by-side", d: "Read your Gmail next to your domain mail, and tidy it up." },
  { icon: Download, t: "Install anywhere", d: "Add it to your phone or desktop like a native app." },
  { icon: Shield, t: "Private by design", d: "Only you can see your mail. Email content is shown safely isolated." },
];

const FAQ = [
  { q: "Do I need to move my domain?", a: "No. Your domain stays where it is. You just add a few records at your domain provider (GoDaddy, Cloudflare, Namecheap…)." },
  { q: "Will my current email stop working?", a: "Not if you use a subdomain like inbox.yourbusiness.com — your existing Outlook or Google mail keeps working untouched. Only point the main domain here if you want all its mail in 3ʙɪ Mail." },
  { q: "How long does setup take?", a: "A few minutes of your time. DNS changes usually take effect within minutes to a few hours; sending often works right away." },
  { q: "Is my mail private?", a: "Yes. Mail and attachments are tied to your account and only you can see them." },
];

function Home() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
            <img src={logoIcon} alt="" width={28} height={28} className="h-7 w-7" />
            <span><span className="text-primary">3ʙɪ</span> Mail</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1 sm:gap-2">
            {signedIn ? (
              <Button asChild><Link to="/mail/$folder" params={{ folder: "inbox" }}>Open inbox</Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button>
                <Button asChild><Link to="/auth" search={{ mode: "up" }}>Get started</Link></Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> AI-assisted email for your brand
              </p>
              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Email on <span className="text-primary">your own</span> domain.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                Bring any domain you own and send and receive at addresses like hello@yourbusiness.com — in one fast inbox, with AI that summarizes and drafts for you.
              </p>
              <div className="mt-8"><DomainStart id="hero-domain" /></div>
              <p className="mt-3 text-sm text-muted-foreground">Free to start · No domain transfer · Works with any domain provider</p>
            </div>
            <InboxMock />
          </div>
        </section>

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

        <section aria-labelledby="features" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <h2 id="features" className="font-display text-3xl font-semibold sm:text-4xl">Everything your inbox should do</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <div key={f.t} className="rounded-2xl border border-border bg-card p-5">
                  <f.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{f.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border/60">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-20">
            <div>
              <h2 className="font-display text-3xl font-semibold">Keep your current email</h2>
              <p className="mt-3 text-muted-foreground">
                Already use Outlook or Google Workspace on your domain? Set up a subdomain like <span className="font-medium text-foreground">inbox.yourbusiness.com</span> and both keep working side by side. We'll warn you before anything could affect existing mail.
              </p>
            </div>
            <ul className="space-y-3 self-center">
              {["Existing mailboxes untouched", "Exact records shown, with copy buttons", "Live check tells you when you're ready"].map((x) => (
                <li key={x} className="flex items-center gap-3"><Check className="h-5 w-5 shrink-0 text-primary" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
        </section>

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

        <section className="border-t border-border/60">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6 md:py-24">
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">Ready for hello@<span className="text-primary">yours</span>?</h2>
            <p className="mt-3 text-muted-foreground">Type your domain to begin. You'll be sending in minutes.</p>
            <div className="mt-8 flex w-full justify-center"><DomainStart id="footer-domain" /></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} 3ʙɪ Mail</span>
          <span className="sm:ml-auto"><Link to="/auth" className="hover:text-foreground">Sign in</Link></span>
        </div>
      </footer>
    </div>
  );
}

function InboxMock() {
  const rows = [
    { from: "Sarah Chen", s: "Proposal for Q4 cleaning contract", to: "hello@magnolia…", unread: true },
    { from: "Stripe", s: "Payout of $2,480 is on its way", to: "billing@3bi.io", unread: true, via: "billing" },
    { from: "Marcus Lee", s: "Re: Saturday booking", to: "hello@magnolia…" },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="rounded-2xl border border-border bg-card shadow-[var(--shadow-glow)]">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Inbox className="h-4 w-4 text-primary" />
          <span className="font-display font-semibold">Inbox</span>
          <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">2</span>
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.s} className="border-b border-border px-4 py-3 last:border-0">
              <div className="flex items-center gap-2 text-sm">
                {r.unread && <span className="h-2 w-2 rounded-full bg-primary" />}
                <span className={r.unread ? "font-semibold" : "text-muted-foreground"}>{r.from}</span>
                {r.via && <span className="rounded bg-accent px-1.5 text-[10px] text-muted-foreground">via {r.via}</span>}
                <span className="ml-auto truncate text-xs text-muted-foreground">{r.to}</span>
              </div>
              <div className="truncate text-sm">{r.s}</div>
            </li>
          ))}
        </ul>
      </div>
      <div className="absolute -bottom-8 right-2 w-64 rounded-xl border border-primary/40 bg-card p-4 shadow-xl sm:-right-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI summary</div>
        <p className="mt-2 text-xs text-muted-foreground">Sarah wants a quote for weekly office cleaning by <span className="text-foreground">Friday</span>. Suggested reply ready.</p>
      </div>
    </div>
  );
}
