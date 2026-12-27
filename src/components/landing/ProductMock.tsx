import { CalendarDays, FileText, Folder, HardDrive, Image, Inbox, MapPin, Mic, Navigation, MonitorUp, Sparkles, Video } from "lucide-react";
import type { ProductId } from "./products";

/** Lightweight, image-free product previews built from page elements. */
export function ProductMock({ id }: { id: ProductId }) {
  return (
    <div aria-hidden className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-glow)]">
      {id === "mail" && <MailMock />}
      {id === "calendar" && <CalendarMock />}
      {id === "drive" && <DriveMock />}
      {id === "meet" && <MeetMock />}
      {id === "maps" && <MapsMock />}
    </div>
  );
}

function Bar({ icon: Icon, title, badge }: { icon: typeof Inbox; title: string; badge?: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-border px-4 py-3">
      <Icon className="h-4 w-4 text-primary" />
      <span className="font-display font-semibold">{title}</span>
      {badge && <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">{badge}</span>}
    </div>
  );
}

function MailMock() {
  return (
    <>
      <Bar icon={Inbox} title="Inbox" badge="2" />
      {[
        { f: "Sarah Chen", s: "Quote for weekly office cleaning", u: true, a: "sales@" },
        { f: "3ʙɪ Calendar", s: "New booking: Deep clean · Sat 10:00", u: true },
        { f: "Marcus Lee", s: "Re: Saturday booking", a: "hello@" },
        { f: "Priya N.", s: "Invoice #1042 attached" },
      ].map((r) => (
        <div key={r.s} className="border-b border-border px-4 py-2.5 text-sm last:border-0">
          <div className="flex min-w-0 items-center gap-2">
            {r.u && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
            <span className={`truncate ${r.u ? "font-semibold" : "text-muted-foreground"}`}>{r.f}</span>
            {r.a && <span className="ml-auto shrink-0 rounded-full bg-primary/15 px-2 text-[10px] font-medium text-primary">via {r.a}</span>}
          </div>
          <div className="truncate">{r.s}</div>
        </div>
      ))}
      <div className="m-3 rounded-xl border border-primary/40 p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI summary</div>
        <p className="mt-1 text-xs text-muted-foreground">Sarah wants a quote by <span className="text-foreground">Friday</span>. Reply ready.</p>
      </div>
    </>
  );
}

function CalendarMock() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const ev: Record<number, [number, string][]> = { 0: [[1, "Standard clean"]], 1: [[3, "Weekly sync"]], 2: [[0, "Deep clean"], [3, "Call"]], 4: [[2, "Move-out"]] };
  return (
    <>
      <Bar icon={CalendarDays} title="This week" />
      <div className="grid grid-cols-5 gap-1.5 p-3">
        {days.map((d, i) => (
          <div key={d}>
            <div className="text-center text-[11px] text-muted-foreground">{d}</div>
            <div className="relative mt-1 h-44 rounded-lg bg-accent">
              {(ev[i] ?? []).map(([slot, t]) => (
                <div key={t} className="absolute inset-x-0.5 rounded-md bg-primary/80 px-1 py-1 text-[9px] font-medium leading-tight text-primary-foreground" style={{ top: `${slot * 24 + 4}%`, height: "20%" }}>{t}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mx-3 mb-3 rounded-xl border border-primary/40 p-3 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">New booking · Quote call</span>
          <span className="ml-auto shrink-0 rounded-full bg-primary/15 px-2 text-[10px] font-medium text-primary">Meets link</span>
        </div>
        <p className="mt-1 truncate text-muted-foreground">via 3bi.io/book/magnolia · Thu 10:00</p>
      </div>
    </>
  );
}

function DriveMock() {
  const files = [
    { icon: Folder, n: "Shared files", m: "12 items" },
    { icon: FileText, n: "Contract.pdf", m: "240 KB", tag: "Shared · link" },
    { icon: FileText, n: "Checklist.docx", m: "38 KB" },
    { icon: Image, n: "Before-after.jpg", m: "2.1 MB", tag: "Password" },
    { icon: Video, n: "Walkthrough.mp4", m: "84 MB" },
  ];
  return (
    <>
      <Bar icon={HardDrive} title="My Drive" />
      <ul>
        {files.map((f) => (
          <li key={f.n} className="flex items-center gap-3 border-b border-border px-4 py-2.5 text-sm last:border-0">
            <f.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{f.n}</span>
            {f.tag && <span className="shrink-0 rounded-full bg-primary/15 px-2 text-[10px] font-medium text-primary">{f.tag}</span>}
            <span className="shrink-0 text-xs text-muted-foreground">{f.m}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function MeetMock() {
  const people = ["Cody", "Sarah", "Marcus", "Priya"];
  return (
    <>
      <Bar icon={Video} title="Weekly sync" badge="REC" />
      <div className="grid grid-cols-2 gap-2 p-3">
        {people.map((p, i) => (
          <div key={p} className={`relative grid aspect-video place-items-center rounded-xl bg-accent ${i === 0 ? "ring-2 ring-primary" : ""}`}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/20 font-display font-semibold text-primary">{p[0]}</span>
            <span className="absolute bottom-1.5 left-2 text-[10px] font-medium">{p}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-2 pb-3">
        {[Mic, Video, MonitorUp].map((I, i) => <span key={i} className="grid h-9 w-9 place-items-center rounded-full bg-accent"><I className="h-4 w-4" /></span>)}
        <span className="rounded-full bg-destructive px-3 py-2 text-[11px] font-semibold text-destructive-foreground">Leave</span>
      </div>
      <div className="mx-3 mb-3 rounded-xl border border-primary/40 p-2.5 text-xs text-muted-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-semibold text-primary">Live captions</span>
          <span className="ml-auto shrink-0 rounded-full bg-primary/15 px-2 text-[10px] font-medium text-primary">AI notes on</span>
        </div>
        <p className="mt-1 truncate">"Let's lock Saturday's schedule…"</p>
      </div>
    </>
  );
}

function MapsMock() {
  return (
    <>
      <Bar icon={Navigation} title="Directions" />
      <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm">
        <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0 flex-1 truncate">Magnolia Maids HQ</span>
        <span className="shrink-0 text-xs text-muted-foreground">Business</span>
      </div>
      <div className="relative h-56 bg-sidebar sm:h-64">
        <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:28px_28px]" />
        <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <path d="M40 170 C 90 160, 80 110, 140 100 S 220 60, 260 30" fill="none" stroke="var(--primary)" strokeWidth="5" strokeLinecap="round" />
          <path d="M118 104 C 128 101, 134 100, 150 97" fill="none" stroke="var(--destructive)" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <span className="absolute bottom-[12%] left-[11%] h-4 w-4 rounded-full border-[3px] border-background bg-card ring-2 ring-primary" />
        <MapPin className="absolute right-[10%] top-[6%] h-7 w-7 text-primary" />
        <div className="absolute bottom-3 right-3 rounded-xl border border-border bg-card px-3 py-2 text-sm"><span className="font-display font-semibold text-primary">18 min</span> <span className="text-muted-foreground">· 6.2 mi · live traffic</span></div>
      </div>
    </>
  );
}
