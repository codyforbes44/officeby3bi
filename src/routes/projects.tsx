import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { H2, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { PROJECTS } from "@/components/landing/parent";

export const Route = createFileRoute("/projects")({
  staticData: { sitemap: true },
  head: () => pageHead("/projects", "Recent work — websites and apps built by Ʒʙɪ", "Websites and tools designed, built and launched by Ʒʙɪ, a local AI resources team in Durant, OK."),
  component: Projects,
});

function Projects() {
  return (
    <ParentShell eyebrow="Durant, OK · Projects" title={<>Recent <span className="text-primary">work</span>.</>} intro="A few things we've designed, built and launched for real people and businesses.">
      <section aria-labelledby="p-h" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 id="p-h" className={H2}>Projects</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROJECTS.map((p) => (
              <li key={p.name}>
                <a href={p.href} target="_blank" rel="noopener" className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 hover:border-primary/60">
                  <span className="grid size-12 place-items-center rounded-xl bg-primary/10 font-display font-bold text-primary">{p.name.split(" ").map((w) => w[0]).join("")}</span>
                  <h3 className="mt-3 flex items-center gap-1 font-display text-lg font-semibold">{p.name}<ArrowUpRight className="size-4 text-muted-foreground" aria-hidden /></h3>
                  <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-muted-foreground">Want yours here? <Link to="/services/$slug" params={{ slug: "websites" }} className="font-medium text-primary hover:underline">See website services</Link>.</p>
        </div>
      </section>
    </ParentShell>
  );
}
