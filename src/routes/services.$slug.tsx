import { createFileRoute, notFound } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { H2, HowItWorks, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { SERVICES } from "@/components/landing/parent";
import { InquiryForm } from "@/components/landing/InquiryForm";
import { Faq } from "@/components/landing/ProductPage";

export const Route = createFileRoute("/services/$slug")({
  // Service URLs are added to the sitemap from SERVICES in sitemap[.]xml.ts.
  staticData: { sitemap: false },
  loader: ({ params }) => {
    const s = SERVICES.find((x) => x.slug === params.slug);
    if (!s) throw notFound();
    return { slug: s.slug };
  },
  head: ({ params, loaderData }) => {
    const s = SERVICES.find((x) => x.slug === (loaderData?.slug ?? params.slug));
    if (!s) return { meta: [{ title: "Service not found — Ʒʙɪ" }, { name: "robots", content: "noindex" }] };
    return pageHead(`/services/${s.slug}`, `${s.name} in Durant, OK — Ʒʙɪ`, `${s.tag} ${s.intro}`.slice(0, 158));
  },
  component: ServicePage,
});

function ServicePage() {
  const { slug } = Route.useLoaderData();
  const s = SERVICES.find((x) => x.slug === slug)!;
  return (
    <ParentShell eyebrow={`Durant, OK · ${s.name}`} title={s.name} intro={`${s.tag} ${s.intro}`}>
      <section aria-labelledby="inc-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="inc-h" className={H2}>What's included</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {s.includes.map((i) => <li key={i} className="flex gap-3 rounded-2xl border border-border bg-card p-4 text-sm"><Check className="size-5 shrink-0 text-primary" aria-hidden />{i}</li>)}
          </ul>
        </div>
      </section>
      <HowItWorks />
      <section id="form" aria-labelledby="form-h" className="border-t border-border/60 bg-sidebar">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="form-h" className={H2}>Book a free chat</h2>
          <p className="mt-2 text-muted-foreground">Tell us a little about your business and we'll reach out.</p>
          <div className="mt-6"><InquiryForm source="contact" /></div>
        </div>
      </section>
      <Faq items={s.faq} />
    </ParentShell>
  );
}
