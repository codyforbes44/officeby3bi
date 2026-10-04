import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import logoIcon from "@/assets/logo-icon.png";
import { SiteFooter } from "./SiteFooter";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display font-semibold">
            <img src={logoIcon} alt="" className="h-7 w-7" />
            <span><span className="text-primary">3ʙɪ</span> Mail</span>
          </Link>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-8 space-y-6 leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:text-primary">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function legalHead(path: string, title: string, description: string) {
  const url = `https://inbox.3bi.io${path}`;
  return {
    meta: [
      { title: `${title} — 3ʙɪ Mail` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — 3ʙɪ Mail` },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
