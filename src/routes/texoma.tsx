import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BedDouble, Megaphone, MessageSquareText, Users } from "lucide-react";
import { H2, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";

const ld = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${BRAND.website}/#texoma`,
  name: BRAND.name,
  url: `${BRAND.appWebsite}/texoma`,
  telephone: BRAND.telephone,
  email: BRAND.supportEmail,
  description: "Turnover and guest services, hospitality staffing marketing, AI guest communications and local marketing for businesses around the Hard Rock Hotel at Lake Texoma and the Pointe Vista corridor.",
  address: { "@type": "PostalAddress", addressLocality: "Durant", addressRegion: "OK", addressCountry: "US" },
  areaServed: ["Lake Texoma", "Marshall County, OK", "Kingston, OK", "Madill, OK", "Durant, OK"],
  parentOrganization: { "@id": `${BRAND.website}/#organization` },
};

export const Route = createFileRoute("/texoma")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead(
      "/texoma",
      "Lake Texoma Resort Services — Ʒʙɪ",
      "Turnover and guest services, hospitality staffing marketing, AI guest communications and local marketing for property owners and businesses around the Hard Rock Hotel at Lake Texoma and Pointe Vista."
    ),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }],
  }),
  component: Texoma,
});

const facts = [
  "The Hard Rock Hotel at Lake Texoma is part of the 2,700-acre Pointe Vista master-planned community, with 19 miles of Lake Texoma shoreline.",
  "Announced scope includes 189 hotel rooms, 25 suites, 168 residence rentals, an 18,000 sq ft conference center and event lawn, a casino, a golf course, an enclosed waterpark, a family entertainment center and an amphitheater.",
  "The master plan includes 2,000+ homes.",
  "The developer publicly projects the project will create 9,000+ jobs.",
];

const services = [
  {
    icon: BedDouble,
    title: "Residence & vacation-home turnover and guest services",
    detail: "Cleaning and turnover, restocking, linen, guest messaging and coordination for residence rentals and second homes — backed by our team's house-cleaning operations experience, bookme.bet booking infrastructure and SixVox messaging.",
  },
  {
    icon: Users,
    title: "Hospitality staffing & recruitment marketing",
    detail: "Hiring campaigns and recruitment marketing for hospitality employers in the corridor.",
  },
  {
    icon: MessageSquareText,
    title: "AI guest communications for local hospitality businesses",
    detail: "SixVox and 3ʙɪ voice + SMS: reservation and inquiry handling, after-hours coverage, review requests and guest updates.",
  },
  {
    icon: Megaphone,
    title: "Local marketing & lead generation",
    detail: "Meta and Google ads and lead funnels for corridor businesses.",
  },
];

function Texoma() {
  return (
    <ParentShell
      eyebrow="Lake Texoma · Marshall County, OK"
      title={<>Lake Texoma <span className="text-primary">Resort Services</span></>}
      intro="For the businesses and property owners growing up around the Hard Rock Hotel at Lake Texoma and the Pointe Vista development — residence-rental owners, Pointe Vista homeowners and local hospitality businesses in the Kingston–Durant–Madill corridor."
    >
      <section aria-labelledby="corridor-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="corridor-h" className={H2}>A corridor about to grow</h2>
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {facts.map((fact) => (
              <li key={fact} className="rounded-2xl border border-border bg-card p-5 text-sm leading-6 text-muted-foreground">{fact}</li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl text-sm leading-6 text-muted-foreground">As the resort corridor grows, the owners and businesses around it will need turnover help, staff, guest communications and marketing. We're positioning now so those services are ready when you are.</p>
        </div>
      </section>

      <section aria-labelledby="services-h" className="border-t border-border/60 bg-sidebar">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="services-h" className={H2}>What we do here</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {services.map((service, index) => (
              <li key={service.title} className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><service.icon className="size-5" aria-hidden /></span>
                  <span className="font-mono text-xs text-primary">0{index + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{service.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{service.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="talk-h" className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:py-20">
          <h2 id="talk-h" className={H2}>Tell us what you're building</h2>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">Own a residence rental or second home near Pointe Vista? Run a hospitality business in the corridor? Tell us about your property or business and we'll talk through what you need.</p>
          <Button asChild size="lg" className="h-12 px-6"><Link to="/contact">Tell us about your property or business <ArrowRight className="size-4" aria-hidden /></Link></Button>
          <p className="text-xs leading-5 text-muted-foreground">3BI is an independent local services company and is not affiliated with Hard Rock International or Pointe Vista.</p>
        </div>
      </section>
    </ParentShell>
  );
}
