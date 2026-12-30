import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Bike,
  CalendarDays,
  Car,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  Flag,
  Footprints,
  Heart,
  Home,
  LocateFixed,
  MapPin,
  Navigation,
  Route,
  Search,
  Share2,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const tabs = [
  { id: "search", label: "Search", icon: Search },
  { id: "traffic", label: "Live traffic", icon: Clock3 },
  { id: "directions", label: "Directions", icon: Navigation },
  { id: "booking", label: "Booking pages", icon: CalendarDays },
  { id: "share", label: "Share", icon: Share2 },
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
        <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground"><MapPin className="h-3.5 w-3.5 text-primary" /> Mapbox</span>
      </div>
      <div className="min-h-[31rem] sm:min-h-[26rem]">{children}</div>
    </div>
  );
}

function MapCanvas({ traffic = false, compact = false }: { traffic?: boolean; compact?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-sidebar ${compact ? "h-44" : "min-h-64 h-full"}`}>
      <div className="absolute inset-0 opacity-50 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:34px_34px]" />
      <svg viewBox="0 0 520 320" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
        <path d="M-30 265 C 80 245, 72 154, 170 160 S 270 92, 365 118 S 442 52, 555 38" fill="none" stroke="var(--muted)" strokeWidth="18" />
        <path d="M-30 265 C 80 245, 72 154, 170 160 S 270 92, 365 118 S 442 52, 555 38" fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" />
        {traffic && <path d="M238 123 C 280 91, 324 107, 365 118" fill="none" stroke="var(--destructive)" strokeWidth="7" strokeLinecap="round" />}
        <path d="M30 52 C 120 82, 155 28, 248 49 S 398 74, 510 15" fill="none" stroke="var(--border)" strokeWidth="4" />
        <path d="M83 330 C 118 255, 179 251, 225 204 S 313 193, 415 229 S 490 250, 550 221" fill="none" stroke="var(--border)" strokeWidth="4" />
      </svg>
      <span className="absolute bottom-[13%] left-[10%] grid h-5 w-5 place-items-center rounded-full border-[3px] border-background bg-primary ring-2 ring-primary/30"><span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" /></span>
      <span className="absolute right-[8%] top-[8%] grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg"><Flag className="h-4 w-4" /></span>
      <span className="absolute bottom-2 left-2 rounded bg-background/80 px-1.5 py-1 text-[8px] text-muted-foreground">© Mapbox © OpenStreetMap</span>
    </div>
  );
}

const places = [
  { name: "Magnolia Maids", detail: "Chicago, IL · Cleaning service", icon: Star },
  { name: "Magnolia Bakery", detail: "108 N State St · Bakery", icon: MapPin },
  { name: "Magnolia Avenue", detail: "Chicago, IL · Street", icon: Route },
];

function SearchView() {
  return (
    <Frame title="Find a place" subtitle="Businesses and addresses as you type">
      <div className="grid sm:grid-cols-[0.86fr_1.14fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5">
          <div className="flex h-11 items-center gap-2 rounded-md border border-primary/50 bg-background px-3"><Search className="h-4 w-4 text-primary" /><span className="text-sm">Magnolia</span><span className="ml-auto text-[10px] text-muted-foreground">Clear</span></div>
          <p className="mt-4 text-[10px] font-semibold uppercase text-muted-foreground">Best matches near you</p>
          <div className="mt-2 divide-y divide-border border-y border-border">{places.map((place, index) => <div key={place.name} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3 ${index === 0 ? "text-primary" : ""}`}><span className="grid h-8 w-8 place-items-center rounded-md bg-muted"><place.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{place.name}</span><span className="block truncate text-[10px] text-muted-foreground">{place.detail}</span></span>{index === 0 && <Check className="h-4 w-4" />}</div>)}</div>
          <div className="mt-4 grid grid-cols-2 gap-2"><Button size="sm" variant="outline"><Clock3 /> Recent</Button><Button size="sm" variant="outline"><Heart /> Saved</Button></div>
        </section>
        <section className="relative min-h-64 sm:min-h-[26rem]"><MapCanvas /><div className="absolute inset-x-3 bottom-6 rounded-md border border-primary/30 bg-card/95 p-3 shadow-lg"><p className="text-sm font-semibold">Magnolia Maids</p><p className="mt-1 text-[10px] text-muted-foreground">2121 N Sheffield Ave, Chicago</p><Button size="sm" className="mt-3 w-full"><Navigation /> Directions</Button></div></section>
      </div>
    </Frame>
  );
}

function TrafficView() {
  return (
    <Frame title="Live-traffic route" subtitle="Magnolia Maids → Willis Tower">
      <div className="grid sm:grid-cols-[1.25fr_0.75fr]"><section className="relative min-h-72 sm:min-h-[26rem]"><MapCanvas traffic /><div className="absolute left-3 top-3 flex gap-2"><span className="rounded-md bg-card/95 px-2 py-1 text-[9px] shadow">Live traffic</span><span className="rounded-md bg-destructive/15 px-2 py-1 text-[9px] text-destructive">Slowdown ahead</span></div></section><aside className="border-t border-border p-4 sm:border-l sm:border-t-0 sm:p-5"><p className="text-[10px] uppercase text-muted-foreground">Fastest route now</p><p className="mt-2 font-display text-3xl font-bold text-primary">18 min</p><p className="text-xs text-muted-foreground">Arrive 10:42 AM · 6.2 mi</p><div className="mt-5 rounded-md border border-primary/30 bg-primary/5 p-3"><p className="text-xs font-semibold">Via I-90 E</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">4 min faster despite one short slowdown.</p></div><div className="mt-3 rounded-md border border-border p-3"><p className="text-xs font-semibold">Alternate · Ashland Ave</p><p className="mt-1 text-[10px] text-muted-foreground">22 min · lighter traffic</p></div><div className="mt-5 flex items-center gap-3 text-[10px] text-muted-foreground"><span className="h-1.5 w-8 rounded-full bg-primary" /> Moving well <span className="h-1.5 w-8 rounded-full bg-destructive" /> Slow</div></aside></div>
    </Frame>
  );
}

function DirectionsView() {
  const steps = [
    ["Head south on Sheffield Ave", "0.3 mi"],
    ["Turn left onto W Webster Ave", "0.7 mi"],
    ["Take I-90 E toward Downtown", "4.6 mi"],
    ["Turn right onto S Wacker Dr", "0.6 mi"],
  ];
  return (
    <Frame title="Turn-by-turn directions" subtitle="Drive, walk, or bike">
      <div className="grid sm:grid-cols-[0.9fr_1.1fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5"><div className="grid grid-cols-3 gap-2"><Button size="sm"><Car /> 18 min</Button><Button size="sm" variant="outline"><Footprints /> 1h 42</Button><Button size="sm" variant="outline"><Bike /> 32 min</Button></div><div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3"><p className="text-[10px] text-muted-foreground">Fastest · live traffic</p><div className="mt-1 flex items-end justify-between gap-2"><span className="font-display text-2xl font-bold text-primary">18 min</span><span className="text-xs">6.2 mi</span></div></div><Button className="mt-3 h-11 w-full"><Navigation /> Start</Button><div className="mt-4 divide-y divide-border">{steps.map(([step, distance], index) => <div key={step} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-muted text-[10px] font-semibold">{index + 1}</span><span className="min-w-0 text-xs leading-4">{step}</span><span className="text-[10px] text-muted-foreground">{distance}</span></div>)}</div></section><section className="min-h-64 sm:min-h-[26rem]"><MapCanvas traffic /></section></div>
    </Frame>
  );
}

function BookingView() {
  return (
    <Frame title="Your visit is booked" subtitle="Directions built into every booking">
      <div className="grid sm:grid-cols-[0.9fr_1.1fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6"><span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-5 w-5" /></span><p className="mt-4 text-[10px] font-semibold uppercase text-primary">Confirmed</p><h3 className="mt-1 text-lg font-semibold">On-site estimate</h3><div className="mt-5 space-y-3 text-xs"><p className="flex gap-3"><CalendarDays className="h-4 w-4 text-primary" /> Tuesday, October 13 · 10:00 AM</p><p className="flex gap-3"><MapPin className="h-4 w-4 text-primary" /> Magnolia Maids<br />2121 N Sheffield Ave, Chicago</p><p className="flex gap-3"><Clock3 className="h-4 w-4 text-primary" /> 18 minutes from your location</p></div><p className="mt-5 text-[10px] leading-4 text-muted-foreground">The confirmation email includes this address, map, and directions link.</p></section><section className="p-4 sm:p-5"><MapCanvas compact /><div className="mt-3 grid gap-2 sm:grid-cols-2"><Button size="sm"><Navigation /> 3ʙɪ directions</Button><Button size="sm" variant="outline"><ExternalLink /> Device maps</Button></div><p className="mt-3 text-center text-[10px] text-muted-foreground">Guests open directions without an account.</p></section></div>
    </Frame>
  );
}

function ShareView() {
  return (
    <Frame title="Share a place or route" subtitle="One link opens on any device">
      <div className="grid sm:grid-cols-[1.05fr_0.95fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5"><MapCanvas compact /><div className="mt-3 rounded-md border border-border p-3"><p className="text-sm font-semibold">Magnolia Maids</p><p className="mt-1 text-[10px] text-muted-foreground">2121 N Sheffield Ave, Chicago</p></div><p className="mt-4 text-[10px] font-semibold uppercase text-muted-foreground">Save as</p><div className="mt-2 grid grid-cols-3 gap-2"><Button size="sm" variant="outline"><Home /> Home</Button><Button size="sm" variant="outline"><Star /> Work</Button><Button size="sm" variant="outline"><Heart /> Customer</Button></div></section><section className="bg-sidebar p-4 sm:p-6"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Share link</p><div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-primary/40 bg-card p-2"><span className="truncate text-[10px]">maps.3bi.io/?q=Magnolia+Maids</span><Button size="icon" variant="ghost" aria-label="Copy Maps link"><Copy className="h-4 w-4" /></Button></div><Button className="mt-3 w-full"><Share2 /> Share place</Button><p className="mt-6 text-[10px] font-semibold uppercase text-muted-foreground">What they see</p><div className="mt-3 rounded-md border border-border bg-card p-4"><div className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><MapPin className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">Magnolia Maids</span><span className="block truncate text-[10px] text-muted-foreground">Shared with you from 3ʙɪ Maps</span></span></div><Button size="sm" className="mt-4 w-full"><LocateFixed /> Open map</Button></div><p className="mt-3 text-center text-[10px] text-muted-foreground">No sign-in required to open the link.</p></section></div>
    </Frame>
  );
}

const views: Record<TabId, () => ReactNode> = { search: SearchView, traffic: TrafficView, directions: DirectionsView, booking: BookingView, share: ShareView };

export function MapsShowcase() {
  const [active, setActive] = useState<TabId>("search");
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
      <div role="tablist" aria-label="Explore 3ʙɪ Maps capabilities" className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          return <Button key={tab.id} ref={(node) => { tabRefs.current[index] = node; }} role="tab" id={`maps-tab-${tab.id}`} aria-selected={selected} aria-controls={`maps-panel-${tab.id}`} tabIndex={selected ? 0 : -1} variant={selected ? "default" : "outline"} className="h-12 shrink-0 snap-start px-4 sm:w-full sm:px-2" onClick={() => setActive(tab.id)} onKeyDown={(event) => selectFromKeyboard(event, index)}><tab.icon className="h-4 w-4" />{tab.label}</Button>;
        })}
      </div>
      <div role="tabpanel" id={`maps-panel-${active}`} aria-labelledby={`maps-tab-${active}`} className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"><ActiveView /></div>
    </div>
  );
}