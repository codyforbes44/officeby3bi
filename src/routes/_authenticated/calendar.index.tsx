import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addDays, addMonths, addWeeks, differenceInCalendarDays, endOfMonth, endOfWeek, format, isSameDay, isSameMonth,
  isToday, startOfDay, startOfMonth, startOfWeek,
} from "date-fns";
import { CalendarClock, ChevronLeft, ChevronRight, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createMeeting } from "@/lib/meet.functions";
import { occurrences, REPEAT_LABEL, repeatToRule, ruleToRepeat, type Repeat } from "@/lib/recurrence";

export const Route = createFileRoute("/_authenticated/calendar/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, { title: "Calendar — 3ʙɪ Calendar" }, { name: "description", content: "Your 3ʙɪ calendar and bookings." }, { property: "og:title", content: "Calendar — 3ʙɪ Calendar" }, { property: "og:description", content: "Your 3ʙɪ calendar and bookings." }] }),
  component: CalendarPage,
});

type View = "month" | "week" | "day" | "agenda";
type Cal = { id: string; name: string; color: string; visible: boolean };
type Ev = {
  id: string; calendar_id: string; title: string; description: string; location: string; start_at: string; end_at: string;
  all_day: boolean; rrule: string | null; color: string | null; guests: string[]; booking_id: string | null; meeting_id: string | null;
};
type Inst = { ev: Ev; start: Date; end: Date; color: string };

const COLORS = ["#a3e635", "#38bdf8", "#f472b6", "#fb923c", "#a78bfa", "#facc15", "#34d399"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_PX = 48;

function rangeFor(view: View, cursor: Date): [Date, Date] {
  if (view === "month") return [startOfWeek(startOfMonth(cursor)), addDays(endOfWeek(endOfMonth(cursor)), 1)];
  if (view === "week") return [startOfWeek(cursor), addDays(endOfWeek(cursor), 1)];
  if (view === "day") return [startOfDay(cursor), addDays(startOfDay(cursor), 1)];
  return [startOfDay(cursor), addDays(startOfDay(cursor), 30)];
}

function useCalendars() {
  return useQuery({
    queryKey: ["calendars"],
    queryFn: async () => {
      const { data, error } = await supabase.from("calendars").select("id,name,color,visible").order("created_at");
      if (error) throw error;
      if (data.length) return data as Cal[];
      const { data: u } = await supabase.auth.getUser();
      const { data: made, error: e2 } = await supabase.from("calendars").insert({ owner_id: u.user!.id, name: "Personal", color: COLORS[0]! }).select("id,name,color,visible");
      if (e2) throw e2;
      return made as Cal[];
    },
  });
}

function CalendarPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<View>(() => (typeof window !== "undefined" && window.innerWidth < 768 ? "agenda" : "month"));
  const [cursor, setCursor] = useState(() => new Date());
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Partial<Ev> | null>(null);
  const { data: cals = [] } = useCalendars();
  const [from, to] = rangeFor(view, cursor);

  const { data: events = [] } = useQuery({
    queryKey: ["calendar_events", from.toISOString(), to.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase.from("calendar_events").select("*")
        .or(`rrule.not.is.null,and(start_at.lt.${to.toISOString()},end_at.gt.${from.toISOString()})`).limit(2000);
      if (error) throw error;
      return data as Ev[];
    },
  });

  useEffect(() => {
    let ch: ReturnType<typeof supabase.channel> | null = null;
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id;
      if (!uid) return;
      ch = supabase.channel(`cal-${uid}-${Math.random().toString(36).slice(2)}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "calendar_events", filter: `owner_id=eq.${uid}` }, () =>
          qc.invalidateQueries({ queryKey: ["calendar_events"] }))
        .subscribe();
    });
    return () => { if (ch) supabase.removeChannel(ch); };
  }, [qc]);

  const calById = useMemo(() => new Map(cals.map((c) => [c.id, c])), [cals]);
  const instances = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out: Inst[] = [];
    for (const ev of events) {
      const cal = calById.get(ev.calendar_id);
      if (!cal?.visible) continue;
      if (term && !`${ev.title} ${ev.location} ${ev.description}`.toLowerCase().includes(term)) continue;
      const s = new Date(ev.start_at), e = new Date(ev.end_at), dur = +e - +s;
      for (const o of occurrences(s, e, ev.rrule, from, to)) out.push({ ev, start: o, end: new Date(+o + dur), color: ev.color || cal.color });
    }
    return out.sort((a, b) => +a.start - +b.start);
  }, [events, calById, q, from, to]);

  const step = (n: number) =>
    setCursor((c) => (view === "month" ? addMonths(c, n) : view === "week" ? addWeeks(c, n) : addDays(c, n * (view === "agenda" ? 30 : 1))));
  const title = view === "month" ? format(cursor, "MMMM yyyy") : view === "day" ? format(cursor, "EEE, MMM d, yyyy")
    : `${format(from, "MMM d")} – ${format(addDays(to, -1), "MMM d, yyyy")}`;

  async function moveTo(inst: Inst, newStart: Date) {
    const delta = +newStart - +inst.start;
    if (!delta) return;
    const base = inst.ev;
    const { error } = await supabase.from("calendar_events").update({
      start_at: new Date(+new Date(base.start_at) + delta).toISOString(),
      end_at: new Date(+new Date(base.end_at) + delta).toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", base.id);
    if (error) return void toast.error(error.message);
    if (base.booking_id) toast.message("Calendar updated. To tell the guest, reschedule from Bookings.");
    qc.invalidateQueries({ queryKey: ["calendar_events"] });
  }

  const newAt = (d: Date, allDay = false) => {
    const s = new Date(d);
    if (!allDay && s.getHours() === 0 && s.getMinutes() === 0) s.setHours(9);
    else if (s.getMinutes() || s.getSeconds()) s.setHours(s.getHours() + 1, 0, 0, 0);
    setEditing({ ...(cals[0] ? { calendar_id: cals[0].id } : {}), start_at: s.toISOString(), end_at: new Date(+s + 3600_000).toISOString(), all_day: allDay, title: "" });
  };

  return (
    <AppShell>
      <div className="flex min-h-0 min-w-0 flex-1">
        <aside className="app-panel hidden w-56 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border p-4 xl:flex">
          <Button onClick={() => newAt(new Date())} className="gap-2"><Plus className="h-4 w-4" /> New event</Button>
          <CalendarList cals={cals} />
          <Button asChild variant="outline" className="gap-2"><Link to="/calendar/booking"><CalendarClock className="h-4 w-4" /> Booking pages</Link></Button>
        </aside>
        <section className="app-workspace flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="app-toolbar flex flex-wrap items-center gap-2 border-b border-border p-2 md:p-3">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>Today</Button>
              <Button variant="ghost" size="icon" aria-label="Next" onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
            <h1 className="min-w-0 flex-1 truncate font-display text-lg font-semibold md:text-xl">{title}</h1>
            <div className="relative order-last w-full sm:order-none sm:w-48">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events" className="pl-8" aria-label="Search events" />
            </div>
            <Select value={view} onValueChange={(v) => setView(v as View)}>
              <SelectTrigger className="w-28" aria-label="View"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="month">Month</SelectItem><SelectItem value="week">Week</SelectItem>
                <SelectItem value="day">Day</SelectItem><SelectItem value="agenda">Agenda</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" className="gap-1 xl:hidden" onClick={() => newAt(new Date())}><Plus className="h-4 w-4" /> New</Button>
            <Button asChild size="sm" variant="outline" className="xl:hidden"><Link to="/calendar/booking">Bookings</Link></Button>
          </header>
          <div className="min-h-0 flex-1 overflow-auto">
            {view === "month" && <MonthView cursor={cursor} from={from} instances={instances} onOpen={(i) => setEditing(i.ev)} onNew={(d) => newAt(d, true)} onMove={moveTo} />}
            {(view === "week" || view === "day") && (
              <TimeGrid days={view === "day" ? [startOfDay(cursor)] : Array.from({ length: 7 }, (_, i) => addDays(from, i))}
                instances={instances} onOpen={(i) => setEditing(i.ev)} onNew={(d) => newAt(d)} onMove={moveTo} />
            )}
            {view === "agenda" && <Agenda instances={instances} onOpen={(i) => setEditing(i.ev)} />}
          </div>
          <div className="border-t border-border p-3 xl:hidden"><CalendarList cals={cals} compact /></div>
        </section>
      </div>
      {editing && <EventDialog ev={editing} cals={cals} onClose={() => setEditing(null)} />}
    </AppShell>
  );
}

function CalendarList({ cals, compact }: { cals: Cal[]; compact?: boolean }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  async function toggle(c: Cal) {
    await supabase.from("calendars").update({ visible: !c.visible }).eq("id", c.id);
    qc.invalidateQueries({ queryKey: ["calendars"] });
  }
  async function add() {
    if (!name.trim()) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("calendars").insert({ owner_id: u.user!.id, name: name.trim(), color: COLORS[cals.length % COLORS.length]! });
    if (error) return void toast.error(error.message);
    setName("");
    qc.invalidateQueries({ queryKey: ["calendars"] });
  }
  return (
    <div className={compact ? "flex flex-wrap items-center gap-3" : "space-y-2"}>
      {!compact && <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Calendars</div>}
      {cals.map((c) => (
        <label key={c.id} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
          <Checkbox checked={c.visible} onCheckedChange={() => toggle(c)} style={{ borderColor: c.color, backgroundColor: c.visible ? c.color : undefined }} />
          <span className="truncate">{c.name}</span>
        </label>
      ))}
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-1">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add calendar" className="h-9" aria-label="New calendar name" />
        <Button type="submit" size="icon" variant="ghost" aria-label="Add calendar"><Plus className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}

function drag(e: DragEvent, key: string) { e.dataTransfer.setData("text/plain", key); e.dataTransfer.effectAllowed = "move"; }
const keyOf = (i: Inst) => `${i.ev.id}|${+i.start}`;

function Chip({ i, onOpen }: { i: Inst; onOpen: (i: Inst) => void }) {
  return (
    <button draggable onDragStart={(e) => drag(e, keyOf(i))} onClick={(e) => { e.stopPropagation(); onOpen(i); }}
      className="block w-full truncate rounded px-1.5 py-0.5 text-left text-xs font-medium text-background"
      style={{ backgroundColor: i.color }} title={i.ev.title}>
      {!i.ev.all_day && <span className="mr-1 opacity-80">{format(i.start, "h:mma").toLowerCase()}</span>}
      {i.ev.title || "(no title)"}
    </button>
  );
}

function MonthView({ cursor, from, instances, onOpen, onNew, onMove }: {
  cursor: Date; from: Date; instances: Inst[]; onOpen: (i: Inst) => void; onNew: (d: Date) => void; onMove: (i: Inst, d: Date) => void;
}) {
  const weeks = Math.ceil(differenceInCalendarDays(addDays(endOfWeek(endOfMonth(cursor)), 1), from) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(from, i));
  const byKey = new Map(instances.map((i) => [keyOf(i), i]));
  return (
    <div className="grid min-h-full grid-cols-7" style={{ gridTemplateRows: `auto repeat(${weeks}, minmax(5.5rem, 1fr))` }}>
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
        <div key={d} className="border-b border-border p-1 text-center text-xs font-semibold text-muted-foreground">{d}</div>
      ))}
      {days.map((d) => {
        const list = instances.filter((i) => isSameDay(i.start, d) || (i.ev.all_day && i.start <= d && i.end > d));
        return (
          <div key={d.toISOString()} onClick={() => onNew(d)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const i = byKey.get(e.dataTransfer.getData("text/plain"));
              if (!i) return;
              const n = new Date(d); n.setHours(i.start.getHours(), i.start.getMinutes());
              onMove(i, n);
            }}
            className={`min-w-0 cursor-pointer space-y-0.5 border-b border-r border-border p-1 ${isSameMonth(d, cursor) ? "" : "bg-muted/30 text-muted-foreground"}`}>
            <div className={`mb-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs ${isToday(d) ? "bg-primary font-bold text-primary-foreground" : ""}`}>{format(d, "d")}</div>
            {list.slice(0, 3).map((i) => <Chip key={keyOf(i)} i={i} onOpen={onOpen} />)}
            {list.length > 3 && <div className="px-1 text-[11px] text-muted-foreground">+{list.length - 3} more</div>}
          </div>
        );
      })}
    </div>
  );
}

function TimeGrid({ days, instances, onOpen, onNew, onMove }: {
  days: Date[]; instances: Inst[]; onOpen: (i: Inst) => void; onNew: (d: Date) => void; onMove: (i: Inst, d: Date) => void;
}) {
  const byKey = new Map(instances.map((i) => [keyOf(i), i]));
  useEffect(() => { document.getElementById("hour-7")?.scrollIntoView({ block: "start" }); }, []);
  return (
    <div className="min-w-[36rem]" style={{ display: "grid", gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0,1fr))` }}>
      <div className="sticky top-0 z-10 border-b border-border bg-background" />
      {days.map((d) => (
        <div key={d.toISOString()} className="sticky top-0 z-10 border-b border-l border-border bg-background p-1 text-center">
          <div className="text-xs text-muted-foreground">{format(d, "EEE")}</div>
          <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-sm ${isToday(d) ? "bg-primary font-bold text-primary-foreground" : ""}`}>{format(d, "d")}</div>
          <div className="space-y-0.5">{instances.filter((i) => i.ev.all_day && i.start <= d && i.end > d).map((i) => <Chip key={keyOf(i)} i={i} onOpen={onOpen} />)}</div>
        </div>
      ))}
      <div>{HOURS.map((h) => <div key={h} id={`hour-${h}`} className="pr-1 text-right text-[11px] text-muted-foreground" style={{ height: HOUR_PX }}>{h ? format(new Date(2000, 0, 1, h), "h a") : ""}</div>)}</div>
      {days.map((d) => (
        <div key={d.toISOString()} className="relative border-l border-border">
          {HOURS.map((h) => (
            <div key={h} className="border-b border-border/50" style={{ height: HOUR_PX }}
              onClick={() => { const n = new Date(d); n.setHours(h); onNew(n); }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const i = byKey.get(e.dataTransfer.getData("text/plain"));
                if (!i) return;
                const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                const n = new Date(d); n.setHours(h, (e.clientY - r.top) > HOUR_PX / 2 ? 30 : 0);
                onMove(i, n);
              }} />
          ))}
          {instances.filter((i) => !i.ev.all_day && isSameDay(i.start, d)).map((i) => {
            const top = (i.start.getHours() + i.start.getMinutes() / 60) * HOUR_PX;
            const h = Math.max(20, ((+i.end - +i.start) / 3600_000) * HOUR_PX);
            return (
              <button key={keyOf(i)} draggable onDragStart={(e) => drag(e, keyOf(i))} onClick={() => onOpen(i)}
                className="absolute left-0.5 right-0.5 overflow-hidden rounded px-1.5 py-0.5 text-left text-xs text-background"
                style={{ top, height: h, backgroundColor: i.color }}>
                <div className="truncate font-semibold">{i.ev.title || "(no title)"}</div>
                <div className="truncate opacity-80">{format(i.start, "h:mm")}–{format(i.end, "h:mm a")}</div>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Agenda({ instances, onOpen }: { instances: Inst[]; onOpen: (i: Inst) => void }) {
  if (!instances.length) return <p className="p-8 text-center text-sm text-muted-foreground">Nothing scheduled in the next 30 days.</p>;
  const groups = new Map<string, Inst[]>();
  for (const i of instances) { const k = format(i.start, "yyyy-MM-dd"); groups.set(k, [...(groups.get(k) ?? []), i]); }
  return (
    <ul className="divide-y divide-border">
      {[...groups.entries()].map(([k, list]) => (
        <li key={k} className="flex gap-4 p-3">
          <div className="w-14 shrink-0 text-center">
            <div className="text-xs text-muted-foreground">{format(list[0]!.start, "EEE")}</div>
            <div className={`text-xl font-semibold ${isToday(list[0]!.start) ? "text-primary" : ""}`}>{format(list[0]!.start, "d")}</div>
            <div className="text-xs text-muted-foreground">{format(list[0]!.start, "MMM")}</div>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            {list.map((i) => (
              <button key={keyOf(i)} onClick={() => onOpen(i)} className="flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-accent">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: i.color }} />
                <span className="w-24 shrink-0 text-sm text-muted-foreground">{i.ev.all_day ? "All day" : `${format(i.start, "h:mm a")}`}</span>
                <span className="min-w-0 truncate text-sm font-medium">{i.ev.title || "(no title)"}</span>
                {i.ev.location && <span className="hidden truncate text-sm text-muted-foreground sm:inline">· {i.ev.location}</span>}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

function EventDialog({ ev, cals, onClose }: { ev: Partial<Ev>; cals: Cal[]; onClose: () => void }) {
  const qc = useQueryClient();
  const s0 = new Date(ev.start_at ?? Date.now()), e0 = new Date(ev.end_at ?? Date.now() + 3600_000);
  const [title, setTitle] = useState(ev.title ?? "");
  const [calendarId, setCalendarId] = useState(ev.calendar_id ?? cals[0]?.id ?? "");
  const [allDay, setAllDay] = useState(!!ev.all_day);
  const [date, setDate] = useState(format(s0, "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(ev.all_day ? addDays(e0, -1) : e0, "yyyy-MM-dd"));
  const [start, setStart] = useState(format(s0, "HH:mm"));
  const [end, setEnd] = useState(format(e0, "HH:mm"));
  const [repeat, setRepeat] = useState<Repeat>(ruleToRepeat(ev.rrule));
  const [location, setLocation] = useState(ev.location ?? "");
  const [guests, setGuests] = useState((ev.guests ?? []).join(", "));
  const [description, setDescription] = useState(ev.description ?? "");
  const [color, setColor] = useState(ev.color ?? "");
  const [addMeet, setAddMeet] = useState(!!ev.meeting_id);
  const [busy, setBusy] = useState(false);

  async function save() {
    const sAt = allDay ? new Date(`${date}T00:00`) : new Date(`${date}T${start}`);
    let eAt = allDay ? addDays(new Date(`${endDate < date ? date : endDate}T00:00`), 1) : new Date(`${endDate < date ? date : endDate}T${end}`);
    if (!allDay && eAt <= sAt) eAt = new Date(+sAt + 3600_000);
    const list = guests.split(/[,\s]+/).map((g) => g.trim()).filter(Boolean);
    if (list.some((g) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g))) return void toast.error("Check the guest email addresses.");
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    let meetingId: string | null = ev.meeting_id ?? null;
    if (addMeet && !meetingId) {
      try { const m = await createMeeting({ data: { title: title.trim() || "Meeting" } }); meetingId = m.code; }
      catch { setBusy(false); return void toast.error("Could not create the video meeting."); }
    } else if (!addMeet) meetingId = null;
    const row = {
      owner_id: u.user!.id, calendar_id: calendarId, title: title.trim(), description, location, all_day: allDay,
      start_at: sAt.toISOString(), end_at: eAt.toISOString(), rrule: repeatToRule(repeat), guests: list, color: color || null,
      meeting_id: meetingId,
      updated_at: new Date().toISOString(),
    };
    const { error } = ev.id ? await supabase.from("calendar_events").update(row).eq("id", ev.id) : await supabase.from("calendar_events").insert(row);
    setBusy(false);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["calendar_events"] });
    onClose();
  }
  async function remove() {
    if (!ev.id) return;
    if (ev.booking_id) return void toast.error("This is a booking. Cancel it from Bookings so the guest is told.");
    if (ev.rrule && !confirm("Delete every occurrence of this repeating event?")) return;
    const { error } = await supabase.from("calendar_events").delete().eq("id", ev.id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["calendar_events"] });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="secure-electric secure-overlay max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{ev.id ? "Edit event" : "New event"}</DialogTitle></DialogHeader>
        <form id="event-form" onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add title" aria-label="Title" className="text-base" />
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="allday">All day</Label>
            <Switch id="allday" checked={allDay} onCheckedChange={setAllDay} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="addmeet">Video meeting (Meets)</Label>
            <Switch id="addmeet" checked={addMeet} onCheckedChange={setAddMeet} />
          </div>
          {ev.meeting_id && <p className="text-xs text-muted-foreground break-all">Join link: {typeof window !== "undefined" ? `${window.location.origin}/m/${ev.meeting_id}` : ""}</p>}
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">Starts</Label><Input type="date" value={date} onChange={(e) => { setDate(e.target.value); if (endDate < e.target.value) setEndDate(e.target.value); }} /></div>
            <div><Label className="text-xs">Ends</Label><Input type="date" value={endDate} min={date} onChange={(e) => setEndDate(e.target.value)} /></div>
            {!allDay && <>
              <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start time" />
              <Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="End time" />
            </>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select value={repeat} onValueChange={(v) => setRepeat(v as Repeat)}>
              <SelectTrigger aria-label="Repeat"><SelectValue /></SelectTrigger>
              <SelectContent>{(Object.keys(REPEAT_LABEL) as Repeat[]).map((r) => <SelectItem key={r} value={r}>{REPEAT_LABEL[r]}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={calendarId} onValueChange={setCalendarId}>
              <SelectTrigger aria-label="Calendar"><SelectValue /></SelectTrigger>
              <SelectContent>{cals.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" aria-label="Location" />
          <Input value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="Guests (emails, comma separated)" aria-label="Guests" />
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Notes" rows={3} aria-label="Notes" />
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Color">
            <button type="button" onClick={() => setColor("")} className={`h-7 rounded-full border px-2 text-xs ${!color ? "border-primary" : "border-border"}`}>Calendar color</button>
            {COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-background ${color === c ? "ring-2 ring-foreground" : ""}`} style={{ backgroundColor: c }} />
            ))}
          </div>
        </form>
        <DialogFooter className="gap-2 sm:justify-between">
          {ev.id ? <Button variant="ghost" onClick={remove} className="gap-2 text-destructive"><Trash2 className="h-4 w-4" /> Delete</Button> : <span />}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" form="event-form" disabled={busy || !calendarId}>Save</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
