import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays, Captions, Check, DoorOpen, Hand, HardDrive, Lock, MessageSquare, MonitorUp,
  PictureInPicture2, ShieldCheck, Sparkles, Users, Video, Wifi, X,
} from "lucide-react";
import { DomainStart } from "@/components/landing/DomainStart";
import { ProductMock } from "@/components/landing/ProductMock";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { Faq, productHead } from "@/components/landing/ProductPage";
import showcase from "@/assets/meet-showcase.jpg";

export const Route = createFileRoute("/products/meet")({
  head: () => productHead(
    "3ʙɪ Meets — Video meetings with AI notes, included free",
    "HD video meetings with guest links, waiting rooms, recordings saved to Drive and AI notes emailed after every call. Included with every 3ʙɪ account.",
    "og-meet.jpg",
  ),
  component: MeetPage,
});

const FEATURES = [
  { icon: Video, t: "HD video & audio", d: "Grid or speaker view with noise reduction that adapts to any connection." },
  { icon: MonitorUp, t: "Screen share with sound", d: "Share a window, a tab or your whole screen — audio included." },
  { icon: DoorOpen, t: "Guest links & waiting room", d: "Guests join from a link with no account. You decide who comes in." },
  { icon: HardDrive, t: "Recordings to Drive", d: "Every recording lands in a Meet Recordings folder, ready to share." },
  { icon: Captions, t: "Live captions & AI notes", d: "Captions during the call, then a transcript and summary in your inbox." },
  { icon: CalendarDays, t: "Built into Calendar", d: "Events and public bookings get a join link automatically." },
  { icon: MessageSquare, t: "Chat & file sharing", d: "Send messages and files mid-call; files save to the host's Drive." },
  { icon: Hand, t: "Raise hand & reactions", d: "Keep big calls orderly with hands up and quick emoji reactions." },
  { icon: Lock, t: "Host controls", d: "Mute, remove, lock the room, add co-hosts or end for everyone." },
  { icon: Users, t: "Personal room", d: "Your own permanent link at meet.3bi.io/r/yourname." },
  { icon: PictureInPicture2, t: "Picture-in-picture", d: "Keep the call floating while you work in other apps." },
  { icon: Wifi, t: "Auto-reconnect", d: "Drops and network switches recover on their own." },
];

const COMPARE: [string, boolean, boolean][] = [
  ["Guests join with no download or account", true, false],
  ["AI summary emailed from your own domain", true, false],
  ["Recordings stored next to your files", true, false],
  ["Booking pages that add the link for you", true, false],
  ["Mail, Calendar, Drive and Maps in the same account", true, false],
];

const PLANS = [
  {
    name: "Guests", price: "Free", per: "always",
    d: "Anyone you invite.",
    items: ["Join from any browser", "No account or download", "Chat, reactions, raise hand", "Live captions"],
  },
  {
    name: "3ʙɪ Suite", price: "Included", per: "with your account", featured: true,
    d: "Everything in Meets, plus Mail, Calendar, Drive and Maps on your domain.",
    items: ["Unlimited meetings", "Personal room & waiting room", "Recordings saved to Drive", "AI transcript & summary", "Calendar & booking links", "Host and co-host controls"],
  },
];

function MeetPage() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:pt-16 lg:grid-cols-2 lg:gap-14 lg:py-24">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Video className="h-3.5 w-3.5" aria-hidden /> 3ʙɪ Meets · Live at meet.3bi.io
              </p>
              <h1 className="mt-4 text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Meetings that <span className="text-primary">take their own notes</span>.
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
                HD video calls anyone can join from a link. Live captions, recordings saved to Drive, and an AI summary in your inbox when you hang up.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#signup" className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90">Start free</a>
                <a href="https://meet.3bi.io" className="inline-flex h-12 items-center justify-center rounded-md border border-border bg-card px-6 font-semibold hover:border-primary/50">Join a meeting</a>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">Live now at meet.3bi.io — guests join from a link, no account or download.</p>
            </div>
            <div className="mx-auto w-full max-w-md lg:max-w-none"><ProductMock id="meet" /></div>
          </div>
        </section>

        <section aria-labelledby="showcase" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="showcase" className="font-display text-2xl font-semibold sm:text-4xl">See it in action</h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {["HD video", "Guest links", "Screen share", "Live captions", "Recordings to Drive", "AI notes"].map((l) => (
                <li key={l} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{l}</li>
              ))}
            </ul>
            <img src={showcase} alt="3ʙɪ Meets: a four-person call on a phone, a recorded screen share with live captions on a computer, and an AI summary email with decisions and action items" width={1600} height={1008} loading="lazy" decoding="async" className="mt-6 h-auto w-full rounded-2xl border border-border" />
          </div>
        </section>

        <section aria-labelledby="features" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="features" className="font-display text-2xl font-semibold sm:text-4xl">Everything a great call needs</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">No plugins, no time limits on your own meetings, no app to install.</p>
            <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-4">
              {FEATURES.map((f) => (
                <div key={f.t} className="w-[78%] shrink-0 snap-start rounded-2xl border border-border bg-card p-5 sm:w-auto">
                  <f.icon className="h-6 w-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{f.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="ai" className="border-t border-border/60 bg-sidebar">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
            <div>
              <Sparkles className="h-7 w-7 text-primary" aria-hidden />
              <h2 id="ai" className="mt-3 font-display text-2xl font-semibold sm:text-4xl">Hang up. Your notes are already in your inbox.</h2>
              <p className="mt-3 text-muted-foreground">When the call ends, 3ʙɪ writes a summary with decisions and action items and emails it from your own domain address — with the full transcript and recording one tap away.</p>
            </div>
            <ol className="space-y-3">
              {["Book or schedule — the link is added for you", "Guests join from any browser, no sign-up", "Captions run live; record with one tap", "Summary + transcript arrive in 3ʙɪ Mail"].map((s, i) => (
                <li key={s} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
                  <span className="min-w-0 pt-2">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="compare" className="border-t border-border/60">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="compare" className="font-display text-2xl font-semibold sm:text-4xl">Why switch from a standalone video app</h2>
            <div className="mt-8 overflow-hidden rounded-2xl border border-border">
              <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 bg-card px-4 py-3 text-sm font-semibold">
                <span>Feature</span><span className="w-14 text-center text-primary">3ʙɪ</span><span className="w-14 text-center text-xs leading-tight text-muted-foreground">Typical apps</span>
              </div>
              {COMPARE.map(([t, a, b]) => (
                <div key={t} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-t border-border px-4 py-3 text-sm">
                  <span className="min-w-0">{t}</span>
                  <span className="flex w-14 justify-center">{a ? <Check className="h-5 w-5 text-primary" aria-label="Yes" /> : <X className="h-5 w-5 text-muted-foreground" aria-label="No" />}</span>
                  <span className="flex w-14 justify-center">{b ? <Check className="h-5 w-5 text-primary" aria-label="Yes" /> : <X className="h-5 w-5 text-muted-foreground" aria-label="Usually not" />}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" aria-labelledby="pricing-h" className="scroll-mt-20 border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="pricing-h" className="text-center font-display text-2xl font-semibold sm:text-4xl">Simple pricing</h2>
            <p className="mt-2 text-center text-muted-foreground">Meets costs nothing extra. Guests never pay.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {PLANS.map((p) => (
                <div key={p.name} className={`flex flex-col rounded-2xl border bg-card p-6 ${p.featured ? "border-primary shadow-[var(--shadow-glow)]" : "border-border"}`}>
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="mt-3"><span className="font-display text-4xl font-bold">{p.price}</span> <span className="text-sm text-muted-foreground">{p.per}</span></p>
                  <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {p.items.map((i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{i}</li>)}
                  </ul>
                  {p.featured && <a href="#signup" className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary font-semibold text-primary-foreground hover:bg-primary/90">Get started</a>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <Faq items={[
          { q: "Do guests need to download anything?", a: "No. Guests open the link in any browser on a phone, tablet or computer and join — no account or app." },
          { q: "Is there a time limit?", a: "No time limits on meetings you host." },
          { q: "Where do recordings go?", a: "Into a Meet Recordings folder in your 3ʙɪ Drive, ready to preview or share by link." },
          { q: "Who gets the AI summary?", a: "The host. It arrives in 3ʙɪ Mail from your own address with decisions, action items and the full transcript." },
          { q: "Does it work on phones?", a: "Yes. Meets is built for phones first — join, share your screen, chat and react from your browser." },
        ]} />

        <section id="signup" aria-labelledby="signup-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 md:py-20">
            <div className="rounded-3xl border border-primary/40 bg-card p-6 sm:p-10">
              <ShieldCheck className="h-7 w-7 text-primary" aria-hidden />
              <h2 id="signup-h" className="mt-3 font-display text-2xl font-semibold sm:text-3xl">Start meeting in two minutes</h2>
              <p className="mt-2 text-muted-foreground">Enter your business domain to create your account. You can host your first meeting right away and connect the domain whenever you're ready.</p>
              <div className="mt-6"><DomainStart id="meet-signup" /></div>
              <p className="mt-3 text-sm text-muted-foreground">Already have an account? <Link to="/auth" className="text-primary underline-offset-4 hover:underline">Sign in</Link></p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
