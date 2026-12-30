import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Folder, Mail, MapPin, Menu, Search, ShieldCheck, Video, Wifi } from "lucide-react";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { InstallDownloadButton } from "@/components/landing/InstallDownloadButton";
import { Button } from "@/components/ui/button";
import logo from "@/assets/3bi-connected-orbit-logo.png.asset.json";
import backdrop from "@/assets/hero-bg.jpg";
import { CtaBand } from "@/components/landing/ProductPage";
import { BRAND } from "@/lib/brand";
import installShareVideo from "@/assets/install-share-final.mp4.asset.json";
import installShareImage from "@/assets/install-share.jpg.asset.json";

const installShareVideoUrl = `${BRAND.website}${installShareVideo.url}`;
const installShareImageUrl = `${BRAND.website}${installShareImage.url}`;

export const Route = createFileRoute("/install")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Download 3ʙɪ — Mail, Calendar, Drive, Meets & Maps" },
    { name: "description", content: "Install 3ʙɪ on your phone or computer. Mail, Calendar, Drive, Meets and Maps in one browser-installed app." },
    { property: "og:title", content: "Download 3ʙɪ — Five apps. One icon." },
    { property: "og:description", content: "Get 3ʙɪ on your home screen or desktop, with Mail, Calendar, Drive, Meets and Maps together." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: `${BRAND.website}/install` },
    { property: "og:image", content: installShareImageUrl },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Download 3ʙɪ — Five apps. One icon. Connected orbit logo and an illustrative phone inbox with Mail, Calendar, Drive, Meets and Maps." },
    { property: "og:video", content: installShareVideoUrl },
    { property: "og:video:secure_url", content: installShareVideoUrl },
    { property: "og:video:type", content: "video/mp4" },
    { property: "og:video:width", content: "1200" },
    { property: "og:video:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: installShareImageUrl },
  ], links: [{ rel: "canonical", href: `${BRAND.website}/install` }] }),
  component: InstallPage,
});

function PhonePreview() {
  return <div aria-label="Illustrative preview of the 3ʙɪ mobile inbox" className="relative mx-auto w-[280px] max-w-full rounded-[36px] border-4 border-border bg-background p-2 shadow-[var(--shadow-glow)] sm:w-[300px]">
    <div className="overflow-hidden rounded-[26px] bg-background">
      <div className="flex h-9 items-center justify-between px-5 text-[10px] font-semibold"><span>9:41</span><span className="h-4 w-20 rounded-full bg-foreground/10" /><Wifi className="size-3" aria-hidden /></div>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3"><Menu className="size-4 text-muted-foreground" aria-hidden /><img src={logo.url} alt="" className="size-6" /><span className="font-display text-sm font-semibold">3ʙɪ Mail</span><span className="ml-auto grid size-6 place-items-center rounded-full bg-primary/15 text-[10px] text-primary">JD</span></div>
      <div className="px-4 pt-4"><div className="flex items-center justify-between"><span className="font-display text-xl font-semibold">Inbox</span><span className="text-[10px] text-primary">3 unread</span></div><div className="mt-3 flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-[11px] text-muted-foreground"><Search className="size-3" aria-hidden />Search mail</div></div>
      <div className="mt-3">
        {[
          { initials: "AM", name: "Alex Morgan", subject: "Ready for tomorrow?", text: "The project files are in Drive.", time: "9:32", unread: true },
          { initials: "3ʙɪ", name: "3ʙɪ Calendar", subject: "Your next meeting is confirmed", text: "Weekly catch-up · 10:00 AM", time: "9:15", unread: true },
          { initials: "JL", name: "Jamie Lee", subject: "A few ideas for the launch", text: "Here’s the updated proposal…", time: "8:48", unread: true },
          { initials: "SK", name: "Sam Kim", subject: "Thanks for your time", text: "Great to meet you yesterday.", time: "Yesterday", unread: false },
        ].map(item => <div key={item.name} className="flex gap-2.5 border-b border-border/60 px-4 py-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[10px] text-primary">{item.initials}</span><div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><span className="truncate text-[11px] font-semibold">{item.name}</span><span className="shrink-0 text-[8px] text-muted-foreground">{item.time}</span></div><p className="mt-1 truncate text-[10px]">{item.subject}</p><p className="mt-1 truncate text-[9px] text-muted-foreground">{item.text}</p></div>{item.unread && <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />}</div>)}
      </div>
      <div className="grid grid-cols-5 gap-1 bg-card px-2 py-3">{[{ icon: Mail, label: "Mail" }, { icon: CalendarDays, label: "Calendar" }, { icon: Folder, label: "Drive" }, { icon: Video, label: "Meets" }, { icon: MapPin, label: "Maps" }].map(({ icon: Icon, label }) => <div key={label} className={`flex flex-col items-center gap-1 text-[8px] ${label === "Mail" ? "text-primary" : "text-muted-foreground"}`}><Icon className="size-4" aria-hidden />{label}</div>)}</div>
      <div className="flex justify-center py-2"><span className="h-1 w-20 rounded-full bg-foreground/40" /></div>
    </div>
  </div>;
}

function InstallPage() {
  return <div className="public-electric min-h-screen bg-background text-foreground">
    <SiteHeader />
    <main>
      <section className="relative isolate overflow-hidden border-b border-border">
        <img src={backdrop} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-background/60" />
        <div className="mx-auto max-w-6xl px-4 public-hero text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Five apps. One icon.</p>
          <h1 className="public-page-title mt-3 font-display font-semibold">Download 3ʙɪ</h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">Mail, Calendar, Drive, Meets and Maps.<br className="hidden sm:block" /> Right on your home screen. Ready for your day.</p>
          <div className="mt-6"><InstallDownloadButton /></div>
          <p className="mt-3 text-xs text-muted-foreground">For iPhone, Android, Mac and Windows · Internet required</p>
          <div className="mt-8"><PhonePreview /></div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 public-section sm:px-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Your everyday workspace</p><h2 className="public-section-title mt-2 font-display font-semibold">One home for your work.</h2></div><Button asChild variant="outline" className="h-11 md:h-9"><Link to="/auth">Open in browser <ArrowRight aria-hidden /></Link></Button></div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[{ icon: SquareIcon, title: "On your home screen", text: "Launch 3ʙɪ from your phone’s home screen or your computer’s app menu." }, { icon: Mail, title: "All five apps together", text: "Your inbox, bookings, files, meetings and maps stay together in one installed app." }, { icon: ShieldCheck, title: "Your account, everywhere", text: "Sign in with your existing 3ʙɪ account. No separate account or app-store download needed." }].map(({ icon: Icon, title, text }) => <div key={title} className="border-t border-primary/20 pt-5"><Icon className="size-5 text-primary" aria-hidden /><h3 className="mt-3 font-display font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div>)}
        </div>
      </section>
      <CtaBand />
    </main>
    <SiteFooter />
  </div>;
}

function SquareIcon({ className }: { className?: string }) { return <img src={logo.url} alt="" className={className} />; }