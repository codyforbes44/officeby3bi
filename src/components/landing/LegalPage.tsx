import { useEffect, useRef, useState, type ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { BRAND } from "@/lib/brand";

type Heading = { id: string; text: string };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const [toc, setToc] = useState<Heading[]>([]);

  // Build the "On this page" list from the section headings after mount.
  useEffect(() => {
    const hs = Array.from(body.current?.querySelectorAll("h2") ?? []);
    setToc(hs.map((h) => {
      if (!h.id) h.id = slug(h.textContent ?? "");
      h.classList.add("scroll-mt-20");
      return { id: h.id, text: h.textContent ?? "" };
    }));
  }, []);

  const links = toc.map((h) => (
    <li key={h.id}><a href={`#${h.id}`} className="flex min-h-11 items-center py-2 text-muted-foreground hover:text-foreground">{h.text}</a></li>
  ));

  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main" className="mx-auto max-w-6xl px-4 public-section sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-12">
        <div className="min-w-0 max-w-3xl">
          <h1 className="public-page-title text-balance font-display font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
          {toc.length > 1 && (
            <details className="mt-6 rounded-lg border border-primary/20 bg-card/90 px-4 lg:hidden">
              <summary className="flex min-h-12 cursor-pointer items-center text-sm font-medium">On this page</summary>
              <ul className="pb-3 text-sm">{links}</ul>
            </details>
          )}
          <div ref={body} className="mt-8 space-y-6 break-words leading-relaxed text-muted-foreground [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:leading-snug [&_h2]:font-semibold [&_h2]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:text-primary">
            {children}
          </div>
        </div>
        {toc.length > 1 && (
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24 text-sm">
              <p className="mb-2 font-medium">On this page</p>
              <ul>{links}</ul>
            </div>
          </nav>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

export function legalHead(path: string, title: string, description: string) {
  const url = `${BRAND.website}${path}`;
  return {
    meta: [
      { title: `${title} — Ʒʙɪ` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Ʒʙɪ` },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
