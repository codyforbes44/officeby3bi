import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Captions,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  FileText,
  Hand,
  HardDrive,
  Link2,
  Mail,
  Mic,
  MicOff,
  MonitorUp,
  MoreHorizontal,
  Play,
  Radio,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
  Video,
  Wifi,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const tabs = [
  { id: "video", label: "HD video", icon: Video },
  { id: "guests", label: "Guest links", icon: Link2 },
  { id: "screen", label: "Screen share", icon: MonitorUp },
  { id: "captions", label: "Live captions", icon: Captions },
  { id: "recordings", label: "Recordings to Drive", icon: HardDrive },
  { id: "notes", label: "AI notes", icon: Sparkles },
] as const;

type TabId = (typeof tabs)[number]["id"];

function Frame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-glow)]"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-sidebar px-3 py-3 sm:px-4"><div className="flex min-w-0 items-center gap-2.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary font-display text-xs font-bold text-primary-foreground">3ʙɪ</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-xs text-muted-foreground">{subtitle}</span></span></div><div className="flex shrink-0 items-center gap-1.5" aria-hidden><span className="h-2 w-2 rounded-full bg-destructive" /><span className="h-2 w-2 rounded-full bg-chart-3" /><span className="h-2 w-2 rounded-full bg-primary" /></div></div><div className="min-h-[30rem] sm:min-h-[25rem]">{children}</div></div>;
}

const people = [
  { name: "Cody", initials: "CF", active: true, muted: false },
  { name: "Jessica", initials: "JS", active: false, muted: false },
  { name: "Marcus", initials: "ML", active: false, muted: true },
  { name: "Priya", initials: "PN", active: false, muted: false },
];

function CallControls() {
  return <div className="flex flex-wrap items-center justify-center gap-2"><Button size="icon" variant="outline" aria-label="Mute microphone"><Mic className="h-4 w-4" /></Button><Button size="icon" variant="outline" aria-label="Turn off camera"><Video className="h-4 w-4" /></Button><Button size="icon" variant="outline" aria-label="Share screen"><MonitorUp className="h-4 w-4" /></Button><Button size="icon" variant="outline" aria-label="More meeting controls"><MoreHorizontal className="h-4 w-4" /></Button><Button size="sm" variant="destructive">Leave</Button></div>;
}

function VideoView() {
  return <Frame title="Weekly project sync" subtitle="HD video · 4 people"><div className="p-3 sm:p-5"><div className="grid grid-cols-2 gap-2 sm:gap-3">{people.map((person) => <div key={person.name} className={`relative grid aspect-video place-items-center overflow-hidden rounded-md border bg-sidebar ${person.active ? "border-primary" : "border-border"}`}><div className="absolute inset-0 bg-gradient-to-br from-muted to-sidebar" /><span className="relative grid h-11 w-11 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">{person.initials}</span><span className="absolute inset-x-2 bottom-2 flex min-w-0 items-center justify-between gap-2"><span className="truncate text-[10px] font-semibold">{person.name}</span>{person.muted ? <MicOff className="h-3.5 w-3.5 shrink-0 text-destructive" /> : <Mic className="h-3.5 w-3.5 shrink-0 text-primary" />}</span>{person.active && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[9px] font-semibold text-primary-foreground">Speaking</span>}</div>)}</div><div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><p className="flex min-w-0 items-center gap-2 truncate text-[10px] text-muted-foreground"><Wifi className="h-3.5 w-3.5 shrink-0 text-primary" /> Excellent connection · HD</p><span className="flex items-center gap-1 text-xs"><Hand className="h-3.5 w-3.5 text-primary" /> 1</span></div><div className="mt-4"><CallControls /></div></div></Frame>;
}

function GuestsView() {
  return <Frame title="Invite guests" subtitle="One link, no account or download"><div className="grid min-h-[30rem] sm:min-h-[25rem] sm:grid-cols-[1fr_0.9fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6"><p className="text-xs font-semibold">Share meeting link</p><div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-primary/40 bg-primary/5 p-2"><span className="truncate text-[10px]">meet.3bi.io/m/project-sync</span><Button size="icon" variant="ghost" aria-label="Copy guest link"><Copy className="h-4 w-4" /></Button></div><div className="mt-5 rounded-md border border-border p-4"><p className="flex items-center gap-2 text-xs font-semibold"><Users className="h-4 w-4 text-primary" /> Waiting room</p><div className="mt-4 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-muted text-[10px] font-semibold">JS</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">Jessica Smith</span><span className="block text-[10px] text-muted-foreground">Ready to join</span></span></div><div className="mt-3 grid grid-cols-2 gap-2"><Button size="sm">Admit</Button><Button size="sm" variant="outline">Deny</Button></div></div><p className="mt-4 flex items-start gap-2 text-[10px] leading-4 text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> You control who enters, and can lock the room at any time.</p></section><section className="bg-sidebar p-4 sm:p-6"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Guest pre-join</p><div className="mt-3 overflow-hidden rounded-md border border-border bg-card"><div className="grid aspect-video place-items-center bg-muted"><span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary"><Video className="h-6 w-6" /></span><span className="absolute sr-only">Camera preview</span></div><div className="p-4"><p className="text-sm font-semibold">Ready to join?</p><p className="mt-1 text-[10px] text-muted-foreground">Weekly project sync · hosted by Cody</p><div className="mt-3 flex gap-2"><Button size="icon" variant="outline"><Mic className="h-4 w-4" /></Button><Button size="icon" variant="outline"><Video className="h-4 w-4" /></Button><Button size="sm" className="flex-1">Ask to join</Button></div></div></div><p className="mt-3 text-center text-[10px] text-muted-foreground">Open in any browser. No sign-up.</p></section></div></Frame>;
}

function ScreenView() {
  return <Frame title="Screen sharing" subtitle="Presentation with sound"><div className="grid min-h-[30rem] sm:min-h-[25rem] sm:grid-cols-[minmax(0,1fr)_12rem]"><section className="border-b border-border p-3 sm:border-b-0 sm:border-r sm:p-5"><div className="grid aspect-video place-items-center overflow-hidden rounded-md border border-primary/40 bg-sidebar p-5"><div className="w-full max-w-md"><p className="text-[9px] font-semibold uppercase text-primary">Magnolia Maids · Q4</p><h3 className="mt-3 text-xl font-semibold sm:text-2xl">A cleaner customer journey</h3><div className="mt-5 grid grid-cols-3 gap-2"><div className="rounded-md bg-primary p-3 text-primary-foreground"><span className="text-lg font-bold">42%</span><span className="block text-[8px]">More bookings</span></div><div className="rounded-md bg-muted p-3"><span className="text-lg font-bold">18h</span><span className="block text-[8px]">Saved monthly</span></div><div className="rounded-md bg-muted p-3"><span className="text-lg font-bold">4.9</span><span className="block text-[8px]">Guest rating</span></div></div></div></div><div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><p className="flex min-w-0 items-center gap-2 truncate text-[10px] text-primary"><Radio className="h-3.5 w-3.5 shrink-0" /> Cody is sharing · Tab audio on</p><Button size="sm" variant="outline"><Square /> Stop</Button></div></section><aside className="p-3 sm:p-4"><p className="text-[10px] font-semibold uppercase text-muted-foreground">In the call</p><div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-1">{people.slice(0, 3).map((person, index) => <div key={person.name} className="relative grid aspect-video place-items-center rounded-md border border-border bg-sidebar"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">{person.initials}</span><span className="absolute bottom-1 left-1 text-[8px]">{person.name}</span>{index === 1 && <span className="absolute right-1 top-1 text-sm">👏</span>}</div>)}</div><div className="mt-4 hidden sm:block"><CallControls /></div></aside></div></Frame>;
}

function CaptionsView() {
  const lines = [{ name: "Cody", text: "Let’s confirm the launch date and owners." }, { name: "Jessica", text: "I can finish the customer email by Thursday." }, { name: "Marcus", text: "I’ll publish the updated booking page Friday morning." }];
  return <Frame title="Live captions" subtitle="Follow every word as it happens"><div className="grid min-h-[30rem] sm:min-h-[25rem] sm:grid-cols-[0.9fr_1.1fr]"><section className="border-b border-border bg-sidebar p-4 sm:border-b-0 sm:border-r sm:p-5"><div className="relative grid aspect-video place-items-center rounded-md border border-primary bg-muted"><span className="grid h-16 w-16 place-items-center rounded-full bg-primary/15 text-lg font-bold text-primary">JS</span><span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[9px] font-semibold text-primary-foreground">Speaking</span><span className="absolute inset-x-3 bottom-3 rounded-md bg-background/90 p-2 text-xs">“I can finish the customer email by Thursday.”</span></div><div className="mt-4"><CallControls /></div></section><section className="p-4 sm:p-5"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div><h3 className="text-sm font-semibold">Transcript</h3><p className="text-[10px] text-muted-foreground">Live · English</p></div><span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">Captions on</span></div><div className="mt-4 space-y-4">{lines.map((line, index) => <div key={line.text} className={index === 1 ? "rounded-md border border-primary/30 bg-primary/5 p-3" : "px-3"}><p className="text-[10px] font-semibold text-primary">{line.name}</p><p className="mt-1 text-xs leading-5">{line.text}</p></div>)}</div><p className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-[10px] text-muted-foreground"><Captions className="h-3.5 w-3.5 text-primary" /> Transcript is saved when the call ends.</p></section></div></Frame>;
}

function RecordingsView() {
  return <Frame title="Meeting recording" subtitle="Saved automatically to 3ʙɪ Drive"><div className="grid min-h-[30rem] sm:min-h-[25rem] sm:grid-cols-[0.9fr_1.1fr]"><section className="border-b border-border bg-sidebar p-4 sm:border-b-0 sm:border-r sm:p-6"><div className="rounded-md border border-border bg-card p-5 text-center"><span className="mx-auto flex w-fit items-center gap-2 rounded-full bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive"><Circle className="h-3 w-3 fill-current" /> REC 00:42:18</span><h3 className="mt-5 text-lg font-semibold">Weekly project sync</h3><p className="mt-1 text-xs text-muted-foreground">4 participants · HD</p><Button size="sm" variant="destructive" className="mt-6"><Square /> Stop recording</Button></div><p className="mt-4 flex items-start gap-2 text-[10px] leading-4 text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Everyone sees when recording starts and stops.</p></section><section className="p-4 sm:p-6"><p className="flex items-center gap-2 text-xs font-semibold"><HardDrive className="h-4 w-4 text-primary" /> Drive / Meet Recordings</p><div className="mt-4 rounded-md border border-primary/40 bg-primary/5 p-4"><div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-md bg-primary text-primary-foreground"><Play className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">Weekly project sync.mp4</span><span className="block truncate text-[10px] text-muted-foreground">42:18 · Recorded today</span></span><CheckCircle2 className="h-4 w-4 text-primary" /></div><div className="mt-4 grid grid-cols-2 gap-2"><Button size="sm" variant="outline"><Play /> Preview</Button><Button size="sm"><Share2 /> Share</Button></div></div><div className="mt-4 divide-y divide-border border-y border-border text-xs"><p className="flex items-center justify-between py-3"><span>Transcript.txt</span><span className="text-primary">Ready</span></p><p className="flex items-center justify-between py-3"><span>AI meeting notes</span><span className="text-primary">Ready</span></p></div><p className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground"><HardDrive className="h-3.5 w-3.5 text-primary" /> Stored next to your other business files.</p></section></div></Frame>;
}

function NotesView() {
  return <Frame title="3ʙɪ Mail" subtitle="Your meeting notes are ready"><div className="grid min-h-[30rem] sm:min-h-[25rem] sm:grid-cols-[0.72fr_1.28fr]"><aside className="border-b border-border bg-sidebar p-4 sm:border-b-0 sm:border-r"><p className="flex items-center gap-2 text-xs font-semibold"><Mail className="h-4 w-4 text-primary" /> Inbox</p><div className="mt-4 rounded-md border border-primary/40 bg-primary/5 p-3"><p className="text-[10px] font-semibold text-primary">3ʙɪ Meets</p><p className="mt-1 text-xs font-semibold">Notes: Weekly project sync</p><p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">Launch date confirmed. Jessica owns the customer email…</p></div><div className="mt-2 rounded-md border border-border p-3 opacity-60"><p className="text-[10px] font-semibold">Sarah Chen</p><p className="mt-1 truncate text-xs">October invoice</p></div></aside><article className="p-4 sm:p-6"><div className="flex items-center gap-2 text-[10px] font-semibold text-primary"><Sparkles className="h-4 w-4" /> AI meeting notes</div><h3 className="mt-2 text-lg font-semibold">Weekly project sync</h3><p className="mt-1 text-[10px] text-muted-foreground">Today · 42 minutes · 4 people</p><section className="mt-5"><p className="text-xs font-semibold">Summary</p><p className="mt-2 text-xs leading-5 text-muted-foreground">The participants confirmed Friday’s launch and assigned the customer email and booking-page update.</p></section><div className="mt-5 grid gap-4 sm:grid-cols-2"><section><p className="text-xs font-semibold">Decisions</p><ul className="mt-2 space-y-2 text-[10px] text-muted-foreground"><li className="flex gap-2"><Check className="h-3.5 w-3.5 shrink-0 text-primary" /> Launch Friday morning</li><li className="flex gap-2"><Check className="h-3.5 w-3.5 shrink-0 text-primary" /> Use the new booking page</li></ul></section><section><p className="text-xs font-semibold">Action items</p><ul className="mt-2 space-y-2 text-[10px] text-muted-foreground"><li><strong className="text-foreground">Jessica</strong> · customer email</li><li><strong className="text-foreground">Marcus</strong> · publish booking page</li></ul></section></div><div className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-4"><Button size="sm" variant="outline"><FileText /> Transcript</Button><Button size="sm"><Play /> Recording</Button></div></article></div></Frame>;
}

const views: Record<TabId, () => ReactNode> = { video: VideoView, guests: GuestsView, screen: ScreenView, captions: CaptionsView, recordings: RecordingsView, notes: NotesView };

export function MeetShowcase() {
  const [active, setActive] = useState<TabId>("video");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const ActiveView = views[active];
  const selectFromKeyboard = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const nextTab = tabs[next];
    if (!nextTab) return;
    setActive(nextTab.id);
    tabRefs.current[next]?.focus();
  };
  return <div className="product-demo"><div role="tablist" aria-label="Explore 3ʙɪ Meets capabilities" className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">{tabs.map((tab, index) => { const selected = active === tab.id; return <Button key={tab.id} ref={(node) => { tabRefs.current[index] = node; }} role="tab" id={`meet-tab-${tab.id}`} aria-selected={selected} aria-controls={`meet-panel-${tab.id}`} tabIndex={selected ? 0 : -1} variant={selected ? "default" : "outline"} className="h-12 shrink-0 snap-start px-4 sm:w-full sm:px-2" onClick={() => setActive(tab.id)} onKeyDown={(event) => selectFromKeyboard(event, index)}><tab.icon className="h-4 w-4" />{tab.label}</Button>; })}</div><div role="tabpanel" id={`meet-panel-${active}`} aria-labelledby={`meet-tab-${active}`} className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"><ActiveView /></div></div>;
}