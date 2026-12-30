import { createFileRoute, Link } from "@tanstack/react-router";
import { Coffee, MessageCircle, Phone } from "lucide-react";
import { H2, HowItWorks, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { Faq } from "@/components/landing/ProductPage";
import { BRAND } from "@/lib/brand";

const ld = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${BRAND.website}/#durant`,
  name: BRAND.name,
  url: `${BRAND.website}/durant`,
  telephone: BRAND.telephone,
  email: BRAND.supportEmail,
  description: "Local AI resources for small businesses and everyday operators, based in Durant, OK, serving Bryan County and the Texoma region.",
  address: { "@type": "PostalAddress", addressLocality: "Durant", addressRegion: "OK", addressCountry: "US" },
  areaServed: ["Durant, OK", "Bryan County, OK", "Texoma region"],
  parentOrganization: { "@id": `${BRAND.website}/#organization` },
};

export const Route = createFileRoute("/durant")({
  staticData: { sitemap: false },
  head: () => ({ ...pageHead("/durant", "Local AI help in Durant, OK — Ʒʙɪ", "Ʒʙɪ is your local AI support in Durant, OK, helping businesses across Bryan County and the Texoma region set up AI, websites and apps."), scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }] }),
  component: Durant,
});

function Durant() {
  return (
    <ParentShell eyebrow="Durant, OK · Bryan County & Texoma" title={<>Your local AI support, <span className="text-primary">right here in Durant</span>.</>} intro="We help shops, trades, clinics, churches, schools and solo operators around Durant, Bryan County and the Texoma region get real time back with AI.">
      <section aria-labelledby="meet-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 public-section sm:px-6">
          <h2 id="meet-h" className={H2}>Talk to a real person</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            <li className="rounded-2xl border border-border bg-card p-5"><Phone className="size-6 text-primary" aria-hidden /><h3 className="mt-3 font-semibold">Call</h3><a href={BRAND.callHref} className="mt-1 inline-flex min-h-10 items-center text-sm text-primary hover:underline">{BRAND.phone}</a></li>
            <li className="rounded-2xl border border-border bg-card p-5"><MessageCircle className="size-6 text-primary" aria-hidden /><h3 className="mt-3 font-semibold">Text</h3><a href={BRAND.smsHref} className="mt-1 inline-flex min-h-10 items-center text-sm text-primary hover:underline">{BRAND.phone}</a></li>
            <li className="rounded-2xl border border-border bg-card p-5"><Coffee className="size-6 text-primary" aria-hidden /><h3 className="mt-3 font-semibold">Grab coffee</h3><p className="mt-1 text-sm text-muted-foreground">Meet in person around Durant — just <Link to="/contact" className="text-primary hover:underline">reach out</Link> to set a time.</p></li>
          </ul>
        </div>
      </section>
      <section aria-labelledby="why-h" className="border-t border-border/60 bg-sidebar">
        <div className="mx-auto max-w-6xl px-4 public-section sm:px-6">
          <h2 id="why-h" className={H2}>Why local matters</h2>
          <ul className="mt-6 grid gap-3 md:grid-cols-3">
            {[["Local & reachable", "Call, text or meet — you'll talk to someone who knows the area."], ["No jargon", "We explain things like a friend would."], ["You own it", "Your accounts, your data, your code. No lock-in."]].map(([t, d]) => <li key={t} className="rounded-2xl border border-border bg-card p-5"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>)}
          </ul>
        </div>
      </section>
      <HowItWorks />
      <Faq items={[
        { q: "Do I have to be in Durant?", a: "No. We're based in Durant and love meeting locally, but we work with people anywhere over phone and video." },
        { q: "What areas do you cover in person?", a: "Durant and Bryan County, plus the wider Texoma region." },
        { q: "I know nothing about AI. Is that okay?", a: "Totally. Most people we help are brand new to it." },
      ]} />
    </ParentShell>
  );
}
