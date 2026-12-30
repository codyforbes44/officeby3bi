import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Bell,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Globe2,
  Link2,
  Mail,
  MapPin,
  RefreshCw,
  Settings2,
  UserRound,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const tabs = [
  { id: "booking", label: "Booking pages", icon: CalendarDays },
  { id: "types", label: "Meeting types", icon: Settings2 },
  { id: "zones", label: "Time zones", icon: Globe2 },
  { id: "invites", label: "Invites from your address", icon: Mail },
  { id: "reminders", label: "Reminders", icon: Bell },
  { id: "meets", label: "Meets links", icon: Video },
] as const;

type TabId = (typeof tabs)[number]["id"];

function Frame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-glow)]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-sidebar px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary font-display text-xs font-bold text-primary-foreground">3ʙɪ</span>
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-xs text-muted-foreground">{subtitle}</span></span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden><span className="h-2 w-2 rounded-full bg-destructive" /><span className="h-2 w-2 rounded-full bg-chart-3" /><span className="h-2 w-2 rounded-full bg-primary" /></div>
      </div>
      <div className="min-h-[28rem] sm:min-h-[25rem]">{children}</div>
    </div>
  );
}

function BookingView() {
  return (
    <Frame title="Magnolia Maids" subtitle="Book a time in seconds">
      <div className="grid min-h-[28rem] sm:min-h-[25rem] sm:grid-cols-[0.85fr_1.15fr]">
        <section className="border-b border-border bg-sidebar p-4 sm:border-b-0 sm:border-r sm:p-6">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary font-display text-sm font-bold text-primary-foreground">MM</span>
          <h3 className="mt-4 text-lg font-semibold">Schedule with us</h3>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">Choose a service and the time that works best. No account needed.</p>
          <div className="mt-5 space-y-2 text-xs"><p className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" /> 30–60 minutes</p><p className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-primary" /> Chicago time</p><p className="flex items-center gap-2"><Video className="h-4 w-4 text-primary" /> Phone, video or on-site</p></div>
        </section>
        <section className="p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Choose a meeting</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button variant="outline" className="h-auto justify-start whitespace-normal border-primary bg-primary/5 p-3 text-left"><span><span className="block text-xs font-semibold">Home quote</span><span className="mt-1 block text-[10px] text-muted-foreground">30 min · Meets</span></span></Button>
            <Button variant="outline" className="h-auto justify-start whitespace-normal p-3 text-left"><span><span className="block text-xs font-semibold">On-site visit</span><span className="mt-1 block text-[10px] text-muted-foreground">60 min · Your address</span></span></Button>
          </div>
          <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}{[6,7,8,9,10,11,12].map((date) => <span key={date} className={date === 9 ? "rounded-md bg-primary py-2 font-bold text-primary-foreground" : "py-2"}>{date}</span>)}</div>
          <div className="mt-4 grid grid-cols-3 gap-2">{["9:00 AM", "10:30 AM", "1:00 PM", "2:30 PM", "4:00 PM"].map((time) => <Button key={time} variant="outline" className="min-h-10 px-1 text-[10px]">{time}</Button>)}</div>
          <Button size="sm" className="mt-4 w-full">Continue</Button>
        </section>
      </div>
    </Frame>
  );
}

function TypesView() {
  const types = [
    { title: "Home quote", detail: "30 min · 15 min buffer", location: "3ʙɪ Meets", icon: Video },
    { title: "On-site visit", detail: "60 min · 30 min buffer", location: "Customer address", icon: MapPin },
    { title: "Follow-up call", detail: "20 min · no buffer", location: "Phone call", icon: UserRound },
  ];
  return (
    <Frame title="Meeting types" subtitle="One booking page, every way you meet">
      <div className="grid min-h-[28rem] sm:min-h-[25rem] sm:grid-cols-[1fr_0.8fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div><h3 className="text-sm font-semibold">Services</h3><p className="text-xs text-muted-foreground">Shown on your public page</p></div><Button size="sm">Add type</Button></div>
          <div className="mt-4 divide-y divide-border border-y border-border">
            {types.map((type, index) => <div key={type.title} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><type.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{type.title}</span><span className="block truncate text-[10px] text-muted-foreground">{type.detail}</span></span><span className="text-[10px] text-muted-foreground">{index === 0 ? "Popular" : "Active"}</span></div>)}
          </div>
        </section>
        <section className="bg-sidebar p-4 sm:p-5">
          <p className="text-xs font-semibold">Home quote</p>
          <div className="mt-4 space-y-3 text-xs"><div className="border-b border-border pb-3"><span className="block text-[10px] text-muted-foreground">Duration</span><span className="mt-1 block">30 minutes</span></div><div className="border-b border-border pb-3"><span className="block text-[10px] text-muted-foreground">Location</span><span className="mt-1 flex items-center gap-2"><Video className="h-3.5 w-3.5 text-primary" /> 3ʙɪ Meets</span></div><div className="border-b border-border pb-3"><span className="block text-[10px] text-muted-foreground">Availability</span><span className="mt-1 block">Mon–Fri · 9:00–4:30</span></div><div><span className="block text-[10px] text-muted-foreground">Buffer</span><span className="mt-1 block">15 minutes after</span></div></div>
        </section>
      </div>
    </Frame>
  );
}

function ZonesView() {
  const pairs = [["9:00 AM", "10:00 AM"], ["10:30 AM", "11:30 AM"], ["1:00 PM", "2:00 PM"]];
  return (
    <Frame title="Time zones" subtitle="Every guest sees the right local time">
      <div className="p-4 sm:p-6">
        <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <section className="rounded-md border border-border bg-sidebar p-4"><div className="flex items-center gap-2 text-xs font-semibold"><Globe2 className="h-4 w-4 text-primary" /> Your availability</div><p className="mt-2 text-lg font-semibold">Chicago</p><p className="text-xs text-muted-foreground">Central Time · UTC−5</p></section>
          <RefreshCw className="mx-auto h-5 w-5 text-primary" />
          <section className="rounded-md border border-primary bg-primary/5 p-4"><div className="flex items-center gap-2 text-xs font-semibold"><UserRound className="h-4 w-4 text-primary" /> Guest sees</div><p className="mt-2 text-lg font-semibold">New York</p><p className="text-xs text-muted-foreground">Eastern Time · UTC−4</p></section>
        </div>
        <div className="mt-5 overflow-hidden rounded-md border border-border">
          <div className="grid grid-cols-2 bg-sidebar px-4 py-2 text-[10px] font-semibold uppercase text-muted-foreground"><span>Your calendar</span><span>Guest booking page</span></div>
          {pairs.map(([owner, guest]) => <div key={owner} className="grid grid-cols-2 border-t border-border px-4 py-3 text-sm"><span>{owner}</span><span className="font-semibold text-primary">{guest}</span></div>)}
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> The calendar event is saved at the same moment for both people—only the displayed time changes.</p>
      </div>
    </Frame>
  );
}

function InvitesView() {
  return (
    <Frame title="Booking confirmed" subtitle="Sent from hello@magnoliamaids.pro">
      <div className="grid min-h-[28rem] sm:min-h-[25rem] sm:grid-cols-[1.05fr_0.95fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-primary"><Check className="h-6 w-6" /></span>
          <h3 className="mt-4 text-lg font-semibold">You’re booked, Jessica.</h3>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">A confirmation and calendar invite are on their way from the business you booked.</p>
          <div className="mt-5 space-y-3 border-y border-border py-4 text-xs"><p className="flex gap-3"><CalendarDays className="h-4 w-4 shrink-0 text-primary" /><span><strong className="block">Home quote</strong>Thursday, October 8 · 10:30 AM</span></p><p className="flex gap-3"><Video className="h-4 w-4 shrink-0 text-primary" /><span><strong className="block">3ʙɪ Meets</strong>Link included in your invite</span></p></div>
          <Button size="sm" className="mt-4"><CalendarCheck /> Add to calendar</Button>
        </section>
        <section className="bg-sidebar p-4 sm:p-6">
          <p className="text-[10px] font-semibold uppercase text-muted-foreground">Email preview</p>
          <div className="mt-3 rounded-md border border-border bg-card p-4">
            <p className="text-[10px] text-muted-foreground">From</p><p className="truncate text-xs font-semibold">Magnolia Maids &lt;hello@magnoliamaids.pro&gt;</p>
            <p className="mt-3 text-[10px] text-muted-foreground">Subject</p><p className="text-xs font-semibold">Confirmed: Home quote</p>
            <div className="mt-4 flex items-center gap-3 rounded-md border border-border p-3"><CalendarDays className="h-7 w-7 text-primary" /><span className="min-w-0"><span className="block truncate text-xs font-semibold">Home quote.ics</span><span className="text-[10px] text-muted-foreground">Works with Google, Apple and Outlook</span></span></div>
          </div>
        </section>
      </div>
    </Frame>
  );
}

function RemindersView() {
  const timeline = [
    { label: "Booking confirmed", detail: "Guest receives invite immediately", icon: CheckCircle2, done: true },
    { label: "Day-before reminder", detail: "Sent to Jessica at 10:30 AM", icon: Bell, done: true },
    { label: "Owner notice", detail: "Delivered to your 3ʙɪ Mail inbox", icon: Mail, done: true },
    { label: "Meeting starts", detail: "Thursday · 10:30 AM", icon: CalendarDays, done: false },
  ];
  return (
    <Frame title="Automatic reminders" subtitle="Less chasing, fewer missed meetings">
      <div className="grid min-h-[28rem] sm:min-h-[25rem] sm:grid-cols-[1fr_0.85fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6">
          <h3 className="text-sm font-semibold">Home quote with Jessica</h3><p className="mt-1 text-xs text-muted-foreground">Thursday, October 8 · 10:30 AM</p>
          <ol className="mt-5 space-y-0">
            {timeline.map((item, index) => <li key={item.label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3"><div className="flex flex-col items-center"><span className={item.done ? "grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground" : "grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground"}><item.icon className="h-4 w-4" /></span>{index < timeline.length - 1 && <span className="h-8 w-px bg-border" />}</div><span className="min-w-0 pb-4"><span className="block text-xs font-semibold">{item.label}</span><span className="mt-1 block text-[10px] text-muted-foreground">{item.detail}</span></span></li>)}
          </ol>
        </section>
        <section className="bg-sidebar p-4 sm:p-6">
          <p className="text-xs font-semibold">Plans changed?</p><p className="mt-2 text-xs leading-5 text-muted-foreground">Every guest gets secure links to update their own booking. You’re notified right away.</p>
          <div className="mt-4 space-y-2"><Button size="sm" variant="outline" className="w-full"><RefreshCw /> Reschedule</Button><Button size="sm" variant="ghost" className="w-full">Cancel booking</Button></div>
          <div className="mt-5 border-t border-border pt-4"><p className="flex items-center gap-2 text-xs font-semibold text-primary"><Bell className="h-4 w-4" /> Reminder delivered</p><p className="mt-1 text-[10px] text-muted-foreground">No manual follow-up needed.</p></div>
        </section>
      </div>
    </Frame>
  );
}

function MeetsView() {
  return (
    <Frame title="Online meeting" subtitle="Video details added automatically">
      <div className="grid min-h-[28rem] sm:min-h-[25rem] sm:grid-cols-[0.9fr_1.1fr]">
        <section className="border-b border-border bg-sidebar p-4 sm:border-b-0 sm:border-r sm:p-6">
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-primary text-primary-foreground"><Video className="h-6 w-6" /></span>
          <h3 className="mt-4 text-lg font-semibold">Home quote</h3><p className="mt-1 text-xs text-muted-foreground">Thursday · 10:30 AM · 30 min</p>
          <div className="mt-5 rounded-md border border-primary/30 bg-primary/5 p-4"><p className="text-[10px] font-semibold uppercase text-primary">3ʙɪ Meets room</p><p className="mt-2 truncate text-xs font-semibold">meet.3bi.io/mag-home-quote</p><p className="mt-2 text-[10px] text-muted-foreground">Guests join from the link—no account or download.</p></div>
          <Button size="sm" className="mt-4 w-full"><Video /> Join meeting</Button>
        </section>
        <section className="p-4 sm:p-6">
          <p className="text-xs font-semibold">Added everywhere it matters</p>
          <div className="mt-4 divide-y divide-border border-y border-border">
            {[{ title: "Guest confirmation", detail: "Join button and room link", icon: Mail }, { title: "Calendar invite", detail: "Meeting URL in location and notes", icon: CalendarCheck }, { title: "Owner calendar", detail: "Open the room from your event", icon: CalendarDays }].map((item) => <div key={item.title} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-4"><item.icon className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0"><span className="block truncate text-xs font-semibold">{item.title}</span><span className="block truncate text-[10px] text-muted-foreground">{item.detail}</span></span><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /></div>)}
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><Link2 className="h-4 w-4 text-primary" /> One room, one reliable link.</p>
        </section>
      </div>
    </Frame>
  );
}

const views: Record<TabId, () => ReactNode> = { booking: BookingView, types: TypesView, zones: ZonesView, invites: InvitesView, reminders: RemindersView, meets: MeetsView };

export function CalendarShowcase() {
  const [active, setActive] = useState<TabId>("booking");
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
  return (
    <div className="product-demo">
      <div role="tablist" aria-label="Explore 3ʙɪ Calendar capabilities" className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          return <Button key={tab.id} ref={(node) => { tabRefs.current[index] = node; }} role="tab" id={`calendar-tab-${tab.id}`} aria-selected={selected} aria-controls={`calendar-panel-${tab.id}`} tabIndex={selected ? 0 : -1} variant={selected ? "default" : "outline"} className="h-12 shrink-0 snap-start px-4 sm:w-full sm:px-2" onClick={() => setActive(tab.id)} onKeyDown={(event) => selectFromKeyboard(event, index)}><tab.icon className="h-4 w-4" />{tab.label}</Button>;
        })}
      </div>
      <div role="tabpanel" id={`calendar-panel-${active}`} aria-labelledby={`calendar-tab-${active}`} className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"><ActiveView /></div>
    </div>
  );
}