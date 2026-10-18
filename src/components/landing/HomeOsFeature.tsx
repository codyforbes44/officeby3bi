import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Cpu, Monitor, ShieldCheck, Smartphone, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import osImg from "@/assets/os-feature.jpg";
import { OS_URL } from "./products";

const POINTS = [
  { icon: Tv, t: "TV launcher & remote", d: "Big cards and arrow-key control for a living-room or lobby screen." },
  { icon: Cpu, t: "Live PC status", d: "CPU, memory, disk and network, refreshed every few seconds." },
  { icon: ShieldCheck, t: "Approval-first assistant", d: "Answers from your real data. Nothing changes until you say yes." },
];

export function HomeOsFeature() {
  return (
    <section aria-labelledby="os-heading" className="border-b border-border py-12 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium uppercase text-primary"><Monitor className="h-3.5 w-3.5" aria-hidden /> Featured</p>
          <h2 id="os-heading" className="mt-4 text-balance font-display text-3xl font-semibold sm:text-4xl">3ʙɪ OS — your whole business on one screen.</h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">All five apps become one calm home screen you control with a TV remote, a keyboard or your thumb.</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Devices">
            {[{ i: Tv, l: "TV" }, { i: Monitor, l: "PC" }, { i: Smartphone, l: "Phone" }].map(({ i: I, l }) => (
              <li key={l} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs"><I className="h-3.5 w-3.5 text-primary" aria-hidden />{l}</li>
            ))}
          </ul>
          <ul className="mt-6 grid gap-4">
            {POINTS.map(({ icon: I, t, d }) => (
              <li key={t} className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10"><I className="h-5 w-5 text-primary" aria-hidden /></span><span className="min-w-0"><span className="block font-medium">{t}</span><span className="block text-sm text-muted-foreground">{d}</span></span></li>
            ))}
          </ul>
          <div className="mt-7 grid gap-3 sm:flex">
            <Button asChild size="lg" className="h-12"><a href={OS_URL} target="_blank" rel="noopener">Explore 3ʙɪ OS <ArrowUpRight className="h-4 w-4" aria-hidden /></a></Button>
            <Button asChild size="lg" variant="outline" className="h-12"><Link to="/auth" search={{ mode: "up" }}>Get started free</Link></Button>
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl border border-primary/20 shadow-[0_30px_80px_-30px_color-mix(in_oklab,var(--primary)_45%,transparent)]">
          <img src={osImg} alt="3ʙɪ OS home screen on a wall TV and a phone, with five glowing app cards" width={1280} height={800} loading="lazy" className="h-full w-full object-cover" />
        </div>
      </div>
    </section>
  );
}
