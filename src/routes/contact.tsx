import { createFileRoute } from "@tanstack/react-router";
import { Clock, Mail, MailWarning, MessagesSquare, Sparkles, Phone, MessageCircle } from "lucide-react";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { InquiryForm } from "@/components/landing/InquiryForm";
import { CtaBand, Faq } from "@/components/landing/ProductPage";
import { BRAND } from "@/lib/brand";

const TITLE = "Contact Ʒʙɪ — Support and setup help";
const DESC = "Email support@3bi.io, call +1 580-217-8444, or send a message. Support and setup help for Ʒʙɪ customers in the US and around the world.";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${BRAND.website}/contact` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${BRAND.website}/contact` }],
  }),
  component: ContactPage,
});

const H2 = "flex items-center gap-2 font-display text-2xl font-semibold sm:text-4xl";

const WAYS = [
  {
    icon: Mail,
    t: "Email us",
    d: BRAND.supportEmail,
    href: `mailto:${BRAND.supportEmail}`,
    cta: "Open your mail app",
  },
  { icon: Phone, t: "Give us a call", d: BRAND.phoneIntl, href: BRAND.callHref, cta: "Call us" },
  { icon: MessageCircle, t: "Send a text", d: BRAND.phoneIntl, href: BRAND.smsHref, cta: "Text us" },
  {
    icon: MessagesSquare,
    t: "Send a request",
    d: "The form below drops your message straight into our support inbox — no account needed.",
    href: "#form",
    cta: "Fill the form",
  },
  {
    icon: MailWarning,
    t: "Report abuse",
    d: "Spam, impersonation or anything breaking our acceptable use policy.",
    href: `mailto:${BRAND.supportEmail}?subject=Abuse%20report`,
    cta: "Report abuse",
  },
];

function ContactPage() {
  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main">
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 md:pt-16 lg:pb-16">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"><Sparkles className="h-3.5 w-3.5" aria-hidden /> Contact</p>
            <h1 className="mt-4 max-w-3xl text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">Talk to a <span className="text-primary">human</span>.</h1>
            <p className="mt-4 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">Need help with Ʒʙɪ or getting your business set up? Email us from anywhere, or call, text or send a message.</p>
          </div>
        </section>

        <section aria-labelledby="ways-h" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <p className="mb-4 text-sm text-muted-foreground">{BRAND.headquarters}. Support is in English. Email us worldwide; phone and text support is coordinated in US Central time.</p>
            <h2 id="ways-h" className={H2}>Ways to reach us</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Pick whichever is easiest — they all end up in the same place.</p>
            <ul className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-4">
              {WAYS.map((w) => (
                <li key={w.t} className="flex w-[78%] shrink-0 snap-start flex-col rounded-2xl border border-border bg-card p-5 sm:w-auto">
                  <w.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{w.t}</h3>
                  <p className="mt-1 min-w-0 text-sm text-muted-foreground">{w.d}</p>
                  <a href={w.href} className="mt-4 inline-flex min-h-10 items-center text-sm font-medium text-primary hover:underline">{w.cta}</a>
                </li>
              ))}
            </ul>
            <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden /> We read everything ourselves and reply to the email you write from.</p>
          </div>
        </section>

        <section id="form" aria-labelledby="form-h" className="scroll-mt-20 border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="form-h" className={H2}><MessagesSquare className="h-7 w-7 shrink-0 text-primary" aria-hidden /> Send a message</h2>
            <p className="mt-2 text-muted-foreground">Tell us what's up — your message goes to {BRAND.supportEmail}. We send system emails from {BRAND.systemEmail}.</p>
            <div className="mt-6"><InquiryForm source="contact" /></div>
          </div>
        </section>

        <Faq items={[
          { q: "Do I need a 3ʙɪ account to contact you?", a: "No. Anyone can email or use the form — guests of your bookings included." },
          { q: "Where does my message go?", a: "Straight into our support inbox in 3ʙɪ Mail. Nothing sits in a queue with a ticket number." },
          { q: "Can I ask about privacy or my data?", a: "Yes. Questions about how we handle mail, files and recordings are welcome — and our privacy policy covers the details." },
          { q: "I found something abusive — what should I do?", a: "Use the abuse link above or write to the same address with 'Abuse report' in the subject. We take it seriously." },
        ]} />

        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
