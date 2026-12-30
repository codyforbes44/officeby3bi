import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, AtSign, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { HeroBackdrop, Faq, CtaBand } from "@/components/landing/ProductPage";
import mailShowcase from "@/assets/mail-showcase.jpg";
import { BRAND } from "@/lib/brand";

const TITLE = "How to set up email with your own domain — 3ʙɪ Mail";
const DESCRIPTION = "Connect business email to a domain you already own. Learn what DNS records do, how to keep existing email working, and how to set up addresses, aliases and AI summaries in 3ʙɪ Mail.";
const URL = `${BRAND.website}/how-to-set-up-email-with-own-domain`;

export const Route = createFileRoute("/how-to-set-up-email-with-own-domain")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" }, { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "Article", headline: TITLE,
      description: DESCRIPTION, mainEntityOfPage: URL,
      author: { "@type": "Organization", name: BRAND.name, url: BRAND.website },
    }) }],
  }),
  component: DomainEmailGuide,
});

const steps = [
  { title: "Choose your domain or a mail subdomain", body: "You need a domain you control and access to its DNS settings. Your domain stays with its current provider. If Google Workspace, Microsoft 365 or another service already receives your email, start with a separate subdomain such as inbox.yourbusiness.com instead of replacing its existing mail records." },
  { title: "Create your account and add the domain", body: "Sign in to 3ʙɪ, open Domains and choose Add another domain. Enter the exact domain or subdomain you want to use for email. The domain page shows the records needed for that address; use those values rather than copying someone else's setup." },
  { title: "Add the DNS records at your domain provider", body: "Open your provider's DNS settings and copy the name, type, value and any priority from the records shown in 3ʙɪ. Providers sometimes add your domain to the record name automatically, so check their instructions before saving. Keep unrelated website and existing mail records intact." },
  { title: "Check the records in 3ʙɪ", body: "Return to Domains and choose Check records. DNS changes may not appear immediately. If a record is missing, compare its name and value with the domain page and check for duplicate or conflicting entries. Sending and receiving have separate requirements: a working sending setup does not prove that incoming mail is connected." },
  { title: "Create addresses and aliases", body: "In Addresses, create the mailbox you want, such as hello@yourbusiness.com, and choose its display name. Under Aliases, add extra addresses such as sales@ and choose the mailbox they deliver to. An alias routes into an existing inbox; it is not a separate user account." },
  { title: "Test both directions before switching over", body: "Send a message from your new address to an inbox at another provider. Reply from that inbox and confirm the reply appears in 3ʙɪ Mail. Check Spam on both sides if it is missing. Only change your existing receiving setup after you understand where incoming messages will go." },
];

function DomainEmailGuide() {
  return <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
    <SiteHeader />
    <main>
      <section className="relative isolate overflow-hidden border-b border-border">
        <HeroBackdrop src={mailShowcase} />
        <div className="relative mx-auto max-w-6xl px-4 public-section sm:px-6">
          <p className="text-xs font-medium uppercase text-primary">3ʙɪ Mail · Setup guide</p>
          <h1 className="public-page-title mt-4 max-w-3xl text-balance font-display font-semibold">How to set up email<br className="hidden sm:block" /> with your own domain.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">Use an address that belongs to your business. Keep your domain where it is, connect its mail records and test delivery before making the move.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild className="min-h-11"><Link to="/auth" search={{ mode: "up" }}>Start free <ArrowRight className="size-4" aria-hidden /></Link></Button>
            <Button asChild variant="outline" className="min-h-11"><Link to="/products/mail">Explore 3ʙɪ Mail</Link></Button>
          </div>
        </div>
      </section>
      <article className="mx-auto max-w-4xl px-4 public-section sm:px-6">
        <h2 className="public-section-title font-display font-semibold">Before you start</h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">Have your domain-provider sign-in handy, along with an existing email address for your account and delivery tests. Buying a domain alone does not create a mailbox: the mail records tell other services where to send messages and which service can send on your behalf.</p>
        <ol className="mt-8 divide-y divide-border">
          {steps.map((step, index) => <li key={step.title} className="flex gap-4 py-7 sm:gap-6"><span className="w-8 shrink-0 font-mono text-sm text-primary">0{index + 1}</span><div className="min-w-0"><h2 className="public-section-title font-display text-xl font-semibold">{step.title}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">{step.body}</p></div></li>)}
        </ol>
        <section className="border-t border-border py-8" aria-labelledby="records-heading">
          <h2 id="records-heading" className="public-section-title font-display font-semibold">What the mail records do</h2>
          <dl className="mt-5 space-y-5 text-sm leading-7">
            <div><dt className="font-semibold">MX · Receiving</dt><dd className="text-muted-foreground">Points incoming mail to its destination. Replacing an existing provider's MX records can move incoming messages away from that provider.</dd></div>
            <div><dt className="font-semibold">SPF · Sending permission</dt><dd className="text-muted-foreground">Identifies services allowed to send for a domain. Do not add competing SPF records at the same name; get help combining existing sending services if needed.</dd></div>
            <div><dt className="font-semibold">DKIM · Message signatures</dt><dd className="text-muted-foreground">Lets recipients check a message's domain signature. Copy the exact verification record shown for your domain.</dd></div>
            <div><dt className="font-semibold">DMARC · Your domain policy</dt><dd className="text-muted-foreground">Tells recipients how to handle authentication failures. Keep an existing policy unless you understand the effects of changing it; stronger policies need a correctly authenticated sending setup.</dd></div>
          </dl>
        </section>
        <section className="border-t border-border py-8" aria-labelledby="next-heading">
          <h2 id="next-heading" className="public-section-title font-display font-semibold">Make the inbox work for you</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {[{ icon: AtSign, title: "One inbox, several roles", body: "Use aliases for sales, support and bookings. Messages show the address they came through." }, { icon: Sparkles, title: "AI when you ask", body: "Open a message to request a summary and suggested reply. Review the draft before sending; organization changes also need your approval." }, { icon: ShieldCheck, title: "Keep checking delivery", body: "Use trusted and blocked sender controls, review Spam and check delivery with real messages. Verified records do not guarantee inbox placement." }].map(item => <div key={item.title}><item.icon className="size-5 text-primary" aria-hidden /><h3 className="mt-3 font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-7 text-muted-foreground">{item.body}</p></div>)}
          </div>
        </section>
        <div className="border-t border-border pt-8"><h2 className="public-section-title font-display text-xl font-semibold">Need a hand with the records?</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Tell us your domain provider and which step is giving you trouble. Do not send passwords or private keys.</p><Button asChild variant="outline" className="mt-4 min-h-11"><Link to="/contact">Contact support <ArrowRight className="size-4" aria-hidden /></Link></Button></div>
      </article>
      <Faq items={[
        { q: "Do I have to transfer my domain?", a: "No. Keep it with your current provider and update only the required DNS records." },
        { q: "Can I keep Google Workspace or Outlook?", a: "Yes. A separate mail subdomain lets you try 3ʙɪ without replacing the receiving records for your main domain. A Google sign-in user can also connect Gmail separately; that does not move domain email into 3ʙɪ." },
        { q: "Why can I send but not receive?", a: "Sending authentication and incoming routing use different records. Check the receiving MX record for the exact domain or subdomain, then send a fresh test from another provider." },
        { q: "Is an alias a separate mailbox?", a: "No. An alias delivers into the existing mailbox you select. A separate mailbox is a different address setup." },
      ]} />
      <CtaBand />
    </main>
    <SiteFooter />
  </div>;
}