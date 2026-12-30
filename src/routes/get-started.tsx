import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { H2, HowItWorks, ParentShell, pageHead } from "@/components/landing/ParentShell";
import { QUIZ, SERVICES, TOOLS } from "@/components/landing/parent";
import { getAdvice } from "@/lib/advisor.functions";

export const Route = createFileRoute("/get-started")({
  staticData: { sitemap: true },
  head: () => pageHead("/get-started", "Get started with Ʒʙɪ — find the right AI tool in 20 seconds", "Answer 3 quick questions or describe your business in your own words, and Ʒʙɪ suggests the AI tools and services that fit. Remote help worldwide."),
  component: GetStarted,
});

function Quiz() {
  const [a1, setA1] = useState<string | null>(null);
  const [a2, setA2] = useState<string | null>(null);
  const [a3, setA3] = useState<string | null>(null);
  const step = !a1 ? 1 : !a2 ? 2 : !a3 ? 3 : 4;
  const pick = QUIZ.q1.options.find((o) => o.id === a1);
  const opt = "min-h-12 rounded-xl border border-border bg-card px-4 py-3 text-left text-sm hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  if (step === 4 && pick) {
    const service = SERVICES.find((s) => s.slug === pick.service)!;
    const tools = TOOLS.filter((t) => (pick.tools as readonly string[]).includes(t.id));
    const doIt = a3 === "Do it for me";
    return (
      <div aria-live="polite" className="rounded-2xl border border-primary/40 bg-card p-5">
        <p className="text-xs font-semibold uppercase text-primary">Our suggestion</p>
        <h3 className="mt-2 font-display text-xl font-semibold">{doIt ? service.name : tools.map((t) => t.name).join(" + ")}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{doIt ? service.tag : tools.map((t) => t.tag).join(" ")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild><Link to="/services/$slug" params={{ slug: service.slug }}>{doIt ? "See this service" : `Get help: ${service.name}`}</Link></Button>
          <Button asChild variant="outline"><Link to="/solutions">See the tools</Link></Button>
          <Button variant="ghost" onClick={() => { setA1(null); setA2(null); setA3(null); }}><RotateCcw className="size-4" aria-hidden /> Start over</Button>
        </div>
      </div>
    );
  }
  const q = step === 1 ? QUIZ.q1.title : step === 2 ? QUIZ.q2.title : QUIZ.q3.title;
  return (
    <div>
      <p className="text-xs text-muted-foreground">Question {step} of 3</p>
      <h3 className="mt-1 font-display text-xl font-semibold">{q}</h3>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {step === 1 && QUIZ.q1.options.map((o) => <button key={o.id} type="button" className={opt} onClick={() => setA1(o.id)}>{o.label}</button>)}
        {step === 2 && QUIZ.q2.options.map((o) => <button key={o} type="button" className={opt} onClick={() => setA2(o)}>{o}</button>)}
        {step === 3 && QUIZ.q3.options.map((o) => <button key={o} type="button" className={opt} onClick={() => setA3(o)}>{o}</button>)}
      </div>
    </div>
  );
}

const EXAMPLES = ["I run a 3-person HVAC company and miss calls while on jobs.", "My salon needs a website where people can book online.", "We re-type the same customer info into 3 spreadsheets every week."];

function Advisor() {
  const ask = useServerFn(getAdvice);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ text?: string; error?: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setRes(null);
    try { setRes(await ask({ data: { text } })); } catch { setRes({ error: "Please write at least a sentence about your business." }); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="advisor" className="text-sm font-medium">Describe your project or problem</label>
      <Textarea id="advisor" value={text} onChange={(e) => setText(e.target.value)} maxLength={1500} rows={4} placeholder="e.g. I run a small bakery and spend hours answering the same questions." />
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((x) => <button key={x} type="button" onClick={() => setText(x)} className="min-h-11 rounded-full border border-border px-3 text-xs text-muted-foreground hover:border-primary/60 hover:text-foreground">{x}</button>)}
      </div>
      <Button type="submit" className="h-11 md:h-9" disabled={busy || text.trim().length < 10}>{busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />} Get my recommendation</Button>
      <p className="text-xs text-muted-foreground">AI suggestions to get you started — a real person at Ʒʙɪ will always confirm the details.</p>
      {res && <div aria-live="polite" className={`whitespace-pre-wrap rounded-2xl border p-4 text-sm ${res.error ? "border-destructive/50 text-destructive" : "border-primary/40 bg-card"}`}>{res.error ?? res.text}</div>}
    </form>
  );
}

function GetStarted() {
  return (
    <ParentShell eyebrow="Get started" title={<>Not sure where to start? <span className="text-primary">We'll point you.</span></>} intro="Answer 3 quick questions, or tell us about your business in your own words. Takes about 20 seconds.">
      <section aria-labelledby="quiz-h" className="border-t border-border/60">
        <div className="mx-auto max-w-3xl px-4 public-section sm:px-6">
          <h2 id="quiz-h" className={H2}>Answer 3 quick questions</h2>
          <div className="mt-6"><Quiz /></div>
        </div>
      </section>
      <section aria-labelledby="adv-h" className="border-t border-border/60 bg-sidebar">
        <div className="mx-auto max-w-3xl px-4 public-section sm:px-6">
          <h2 id="adv-h" className={H2}>Tell us what you need</h2>
          <p className="mt-2 text-muted-foreground">Our AI project advisor suggests the Ʒʙɪ tools and services that fit, plus a simple next step.</p>
          <div className="mt-6"><Advisor /></div>
        </div>
      </section>
      <HowItWorks />
    </ParentShell>
  );
}
