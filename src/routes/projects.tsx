import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { H2, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { PROJECTS, type Project } from "@/components/landing/parent";

export const Route = createFileRoute("/projects")({
  staticData: { sitemap: true },
  head: () => pageHead("/projects", "Recent work — websites and apps built by Ʒʙɪ", "Browser, SixVox, YouCut, Eskimo Snow, LinkDen, Woody Ford, Xspaces and more — sites and apps built by Ʒʙɪ in Durant, OK."),
  component: Projects,
});

function Cover({ p }: { p: Project }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="aspect-[1200/630] w-full overflow-hidden border-b border-border bg-muted">
      {failed ? (
        <div className="grid size-full place-items-center font-display text-3xl font-bold text-primary">{p.name.split(" ").map((w) => w[0]).join("").slice(0, 3)}</div>
      ) : (
        <img src={p.image} alt={`${p.name} preview`} width={1200} height={630} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover transition duration-300 group-hover:scale-[1.02]" />
      )}
    </div>
  );
}

function Card({ p, big }: { p: Project; big?: boolean }) {
  return (
    <a href={p.href} target="_blank" rel="noopener" className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:border-primary/60">
      <Cover p={p} />
      <div className="flex flex-1 flex-col p-5">
        {big && <span className="mb-2 w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Featured</span>}
        <h3 className={`flex items-center gap-1 font-display font-semibold ${big ? "text-2xl" : "text-lg"}`}>{p.name}<ArrowUpRight className="size-4 text-muted-foreground" aria-hidden /></h3>
        <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
        <p className="mt-auto pt-3 text-xs font-medium text-primary">{p.host}</p>
      </div>
    </a>
  );
}

function Projects() {
  const featured = PROJECTS.filter((p) => p.featured);
  const rest = PROJECTS.filter((p) => !p.featured);
  return (
    <ParentShell eyebrow="Durant, OK · Projects" title={<>Recent <span className="text-primary">work</span>.</>} intro="A few things we've designed, built and launched for real people and businesses.">
      <section aria-labelledby="p-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="p-h" className={H2}>Featured</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {featured.map((p) => <li key={p.name}><Card p={p} big /></li>)}
          </ul>
          <h2 className={`${H2} mt-14`}>More projects</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((p) => <li key={p.name}><Card p={p} /></li>)}
          </ul>
          <p className="mt-8 text-sm text-muted-foreground">Want yours here? <Link to="/services/$slug" params={{ slug: "websites" }} className="font-medium text-primary hover:underline">See website services</Link>.</p>
        </div>
      </section>
    </ParentShell>
  );
}
