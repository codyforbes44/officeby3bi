import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ExternalLink, Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { CtaBand } from "@/components/landing/ProductPage";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { RESOURCES, RESOURCE_CATEGORIES } from "@/components/landing/resources";
import { BRAND } from "@/lib/brand";

const TITLE = "AI & Partner Resources — Ʒʙɪ";
const DESC = "AI tools and partner picks from Ʒʙɪ (3BI) for independent professionals, small businesses and everyday operators worldwide.";

export const Route = createFileRoute("/resources")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${BRAND.website}/resources` },
    ],
    links: [{ rel: "canonical", href: `${BRAND.website}/resources` }],
  }),
  component: ResourcesPage,
});

const chip = "min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors";

/** Show the affiliate disclosure only when at least one listed link is a partner link. */
const HAS_AFFILIATE = RESOURCES.some((r) => r.affiliate);

function ResourcesPage() {
  const [cat, setCat] = useState<string>("All");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return RESOURCES.filter((r) => (cat === "All" || r.category === cat) && (!s || `${r.name} ${r.description} ${r.category}`.toLowerCase().includes(s)));
  }, [cat, q]);

  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main" className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 md:pt-16">
        <p className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Resources</p>
        <h1 className="mt-4 max-w-3xl text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl">Hand-picked tools <span className="text-primary">worth your time</span>.</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">The AI tools and partner picks we actually use — assistants, writing, images and video, research, coding, productivity, SaaS, finance and biohacking.</p>
        {HAS_AFFILIATE && (
          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted-foreground/80">Disclosure: some links are affiliate links; 3ʙɪ may earn a commission at no cost to you.</p>
        )}

        <div className="relative mt-8 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools" aria-label="Search tools" className="h-12 pl-9" />
        </div>
        <div role="group" aria-label="Categories" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {["All", ...RESOURCE_CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              className={`${chip} ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>{c}</button>
          ))}
        </div>

        {list.length ? (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {list.map((r) => (
              <li key={r.name} className="flex flex-col rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 font-display font-bold text-primary" aria-hidden>{r.name[0]}</span>
                  <div className="min-w-0">
                    <h2 className="font-semibold">{r.name}</h2>
                    <p className="text-xs text-muted-foreground">{r.category}</p>
                  </div>
                  {r.featured && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                      <Sparkles className="h-3 w-3" aria-hidden /> Featured
                    </span>
                  )}
                </div>
                <p className="mt-3 flex-1 text-sm text-muted-foreground">{r.description}</p>
                <a href={r.url} target="_blank" rel="sponsored noopener noreferrer"
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                  Visit {r.name} <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 text-muted-foreground">No tools match that search.</p>
        )}
      </main>
      <CtaBand />
      <SiteFooter />
    </div>
  );
}
