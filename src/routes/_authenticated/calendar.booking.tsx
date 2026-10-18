import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { ArrowLeft, Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useMailboxes } from "@/components/mail/AppShell";
import { cancelBookingAsOwner, rescheduleBookingAsOwner } from "@/lib/booking.functions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/calendar/booking")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, { title: "Booking pages — 3ʙɪ Calendar" }, { name: "description", content: "Manage booking pages, meeting types, availability and bookings." }, { property: "og:title", content: "Booking pages — 3ʙɪ Calendar" }, { property: "og:description", content: "Manage booking pages, meeting types, availability and bookings." }] }),
  component: BookingSettings,
});

type Page = { id: string; slug: string; name: string; description: string; color: string; time_zone: string; mailbox_id: string | null; active: boolean };
type EType = { id: string; page_id: string; slug: string; name: string; description: string; duration_min: number; location_kind: string; location_detail: string; buffer_min: number; min_notice_min: number; max_days_ahead: number; daily_limit: number | null; questions: any; active: boolean; add_meet_link: boolean };
type Rule = { id: string; page_id: string; weekday: number | null; on_date: string | null; start_time: string | null; end_time: string | null };
type Booking = { id: string; page_id: string; guest_name: string; guest_email: string; guest_phone: string | null; notes: string | null; start_at: string; end_at: string; status: string; event_type_id: string | null };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const zones = (() => { try { return (Intl as any).supportedValuesOf("timeZone") as string[]; } catch { return ["America/Chicago", "America/New_York", "America/Denver", "America/Los_Angeles", "UTC"]; } })();
const uid = async () => (await supabase.auth.getUser()).data.user!.id;

function BookingSettings() {
  const qc = useQueryClient();
  const { data: pages = [] } = useQuery({
    queryKey: ["booking_pages"],
    queryFn: async () => (await supabase.from("booking_pages").select("*").order("created_at")).data as Page[],
  });
  const [sel, setSel] = useState<string | null>(null);
  const [editPage, setEditPage] = useState<Partial<Page> | null>(null);
  const page = pages.find((p) => p.id === sel) ?? pages[0];

  return (
    <AppShell>
      <div className="app-workspace min-w-0 flex-1 overflow-y-auto p-4 pb-[max(6rem,env(safe-area-inset-bottom))] md:p-6 lg:pb-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="ghost" size="icon" aria-label="Back to calendar"><Link to="/calendar"><ArrowLeft className="h-4 w-4" /></Link></Button>
            <h1 className="flex-1 font-display text-2xl font-bold">Booking pages</h1>
            <Button onClick={() => setEditPage({ name: "", slug: "", description: "", color: "#a3e635", time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, mailbox_id: null, active: true })} className="gap-2"><Plus className="h-4 w-4" /> New page</Button>
          </div>
          {pages.length === 0 ? (
            <div className="app-card rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
              Create a booking page for each business — for example one for Magnolia Maids sending from hello@magnoliamaids.pro.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {pages.map((p) => (
                  <Button key={p.id} variant={page?.id === p.id ? "default" : "outline"} size="sm" onClick={() => setSel(p.id)}>
                    <span className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />{p.name}
                  </Button>
                ))}
              </div>
              {page && <PageDetail page={page} onEdit={() => setEditPage(page)} />}
            </>
          )}
        </div>
      </div>
      {editPage && <PageDialog page={editPage} onClose={() => setEditPage(null)} onSaved={(id) => { setSel(id); qc.invalidateQueries({ queryKey: ["booking_pages"] }); }} />}
    </AppShell>
  );
}

function PageDialog({ page, onClose, onSaved }: { page: Partial<Page>; onClose: () => void; onSaved: (id: string) => void }) {
  const { data: boxes = [] } = useMailboxes();
  const [f, setF] = useState(page);
  const [busy, setBusy] = useState(false);
  async function save() {
    const slug = slugify(f.slug || f.name || "");
    if (!f.name?.trim() || !slug) return void toast.error("Add a name.");
    setBusy(true);
    const row = { owner_id: await uid(), name: f.name.trim(), slug, description: f.description ?? "", color: f.color ?? "#a3e635", time_zone: f.time_zone ?? "UTC", mailbox_id: f.mailbox_id ?? null, active: f.active ?? true };
    const res = page.id ? await supabase.from("booking_pages").update(row).eq("id", page.id).select("id").single() : await supabase.from("booking_pages").insert(row).select("id").single();
    setBusy(false);
    if (res.error) return void toast.error(res.error.code === "23505" ? "That link is taken. Try another." : res.error.message);
    onSaved(res.data.id);
    onClose();
  }
  async function remove() {
    if (!page.id || !confirm("Delete this booking page, its meeting types and booking history?")) return;
    await supabase.from("booking_pages").delete().eq("id", page.id);
    onSaved("");
    onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="secure-electric secure-overlay max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{page.id ? "Edit booking page" : "New booking page"}</DialogTitle></DialogHeader>
        <form id="page-form" className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div><Label>Business name</Label><Input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value, slug: page.id ? (f.slug ?? "") : slugify(e.target.value) })} placeholder="Magnolia Maids" /></div>
          <div><Label>Link</Label>
            <div className="flex items-center gap-1 text-sm"><span className="text-muted-foreground">/book/</span><Input value={f.slug ?? ""} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} /></div></div>
          <div><Label>Send emails from</Label>
            <Select value={f.mailbox_id ?? "none"} onValueChange={(v) => setF({ ...f, mailbox_id: v === "none" ? null : v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Don't send emails</SelectItem>
                {boxes.map((b) => <SelectItem key={b.id} value={b.id}>{b.address}</SelectItem>)}
              </SelectContent>
            </Select></div>
          <div><Label>Time zone</Label>
            <Select value={f.time_zone ?? "UTC"} onValueChange={(v) => setF({ ...f, time_zone: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">{zones.map((z) => <SelectItem key={z} value={z}>{z.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
            </Select></div>
          <div><Label>Description</Label><Textarea rows={3} value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div className="flex items-center gap-3"><Label>Color</Label><input type="color" value={f.color ?? "#a3e635"} onChange={(e) => setF({ ...f, color: e.target.value })} className="h-9 w-14 rounded border border-border bg-transparent" aria-label="Color" /></div>
          <div className="flex items-center justify-between"><Label htmlFor="pg-active">Page is live</Label><Switch id="pg-active" checked={f.active ?? true} onCheckedChange={(v) => setF({ ...f, active: v })} /></div>
        </form>
        <DialogFooter className="gap-2 sm:justify-between">
          {page.id ? <Button variant="ghost" className="text-destructive" onClick={remove}>Delete page</Button> : <span />}
          <Button type="submit" form="page-form" disabled={busy}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PageDetail({ page, onEdit }: { page: Page; onEdit: () => void }) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/book/${page.slug}` : `/book/${page.slug}`;
  return (
    <div className="space-y-4">
      <div className="app-card flex flex-wrap items-center gap-2 rounded-lg border border-border p-4">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{page.name} {!page.active && <span className="text-xs text-muted-foreground">(off)</span>}</div>
          <div className="truncate text-sm text-muted-foreground">{url}</div>
        </div>
        <Button variant="outline" size="sm" className="gap-1" onClick={() => { navigator.clipboard.writeText(url); toast.success("Link copied"); }}><Copy className="h-3.5 w-3.5" /> Copy</Button>
        <Button asChild variant="outline" size="sm" className="gap-1"><a href={url} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /> Open</a></Button>
        <Button size="sm" onClick={onEdit}>Edit</Button>
      </div>
      <Tabs defaultValue="bookings">
        <TabsList><TabsTrigger value="bookings">Bookings</TabsTrigger><TabsTrigger value="types">Meeting types</TabsTrigger><TabsTrigger value="hours">Availability</TabsTrigger></TabsList>
        <TabsContent value="bookings"><BookingsList page={page} /></TabsContent>
        <TabsContent value="types"><TypesEditor page={page} /></TabsContent>
        <TabsContent value="hours"><Availability page={page} /></TabsContent>
      </Tabs>
    </div>
  );
}

function TypesEditor({ page }: { page: Page }) {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({
    queryKey: ["booking_event_types", page.id],
    queryFn: async () => (await supabase.from("booking_event_types").select("*").eq("page_id", page.id).order("created_at")).data as EType[],
  });
  const [edit, setEdit] = useState<Partial<EType> | null>(null);
  return (
    <div className="space-y-3">
      {types.map((t) => (
        <button key={t.id} onClick={() => setEdit(t)} className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left hover:border-primary">
          <div className="min-w-0 flex-1"><div className="font-medium">{t.name} {!t.active && <span className="text-xs text-muted-foreground">(off)</span>}</div>
            <div className="text-sm text-muted-foreground">{t.duration_min} min · /book/{page.slug}/{t.slug}</div></div>
        </button>
      ))}
      <Button variant="outline" className="gap-2" onClick={() => setEdit({ name: "", duration_min: 30, location_kind: "phone", location_detail: "", buffer_min: 0, min_notice_min: 240, max_days_ahead: 60, daily_limit: null, questions: [], active: true, description: "" })}><Plus className="h-4 w-4" /> Add meeting type</Button>
      {edit && <TypeDialog page={page} t={edit} onClose={() => setEdit(null)} onSaved={() => qc.invalidateQueries({ queryKey: ["booking_event_types", page.id] })} />}
    </div>
  );
}

function TypeDialog({ page, t, onClose, onSaved }: { page: Page; t: Partial<EType>; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(t);
  const [qText, setQText] = useState(((t.questions as any[]) ?? []).map((q) => `${q.label}${q.required ? " *" : ""}`).join("\n"));
  const num = (k: keyof EType) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value === "" ? null : Number(e.target.value) });
  async function save() {
    if (!f.name?.trim()) return void toast.error("Add a name.");
    const questions = qText.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 10).map((l, i) => ({ id: `q${i + 1}`, label: l.replace(/\s*\*$/, "").slice(0, 200), required: /\*$/.test(l) }));
    const row = {
      owner_id: await uid(), page_id: page.id, name: f.name.trim(), slug: slugify(f.slug || f.name), description: f.description ?? "",
      duration_min: f.duration_min ?? 30, location_kind: f.location_kind ?? "phone", location_detail: f.location_detail ?? "",
      buffer_min: f.buffer_min ?? 0, min_notice_min: f.min_notice_min ?? 0, max_days_ahead: f.max_days_ahead ?? 60,
      daily_limit: f.daily_limit || null, questions, active: f.active ?? true, add_meet_link: f.add_meet_link ?? false,
    };
    const { error } = t.id ? await supabase.from("booking_event_types").update(row).eq("id", t.id) : await supabase.from("booking_event_types").insert(row);
    if (error) return void toast.error(error.code === "23505" ? "Another meeting type uses that name." : error.message);
    onSaved(); onClose();
  }
  async function remove() {
    if (!t.id || !confirm("Delete this meeting type?")) return;
    await supabase.from("booking_event_types").delete().eq("id", t.id);
    onSaved(); onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="secure-electric secure-overlay max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t.id ? "Edit meeting type" : "New meeting type"}</DialogTitle></DialogHeader>
        <form id="type-form" className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="col-span-2"><Label>Name</Label><Input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="1-hour cleaning estimate" /></div>
          <div className="col-span-2"><Label>Description</Label><Textarea rows={2} value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div><Label>Length (min)</Label><Input type="number" min={5} max={720} value={f.duration_min ?? ""} onChange={num("duration_min")} /></div>
          <div><Label>Buffer between (min)</Label><Input type="number" min={0} max={240} value={f.buffer_min ?? 0} onChange={num("buffer_min")} /></div>
          <div><Label>Location</Label>
            <Select value={f.location_kind ?? "phone"} onValueChange={(v) => setF({ ...f, location_kind: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="phone">Phone call</SelectItem><SelectItem value="in_person">In person</SelectItem><SelectItem value="video">Video call</SelectItem><SelectItem value="none">None</SelectItem></SelectContent>
            </Select></div>
          <div><Label>Details</Label><Input value={f.location_detail ?? ""} onChange={(e) => setF({ ...f, location_detail: e.target.value })} placeholder="Address or link" /></div>
          <div><Label>Min notice (hours)</Label><Input type="number" min={0} value={Math.round((f.min_notice_min ?? 0) / 60)} onChange={(e) => setF({ ...f, min_notice_min: Number(e.target.value) * 60 })} /></div>
          <div><Label>Book up to (days ahead)</Label><Input type="number" min={1} max={365} value={f.max_days_ahead ?? 60} onChange={num("max_days_ahead")} /></div>
          <div><Label>Max per day</Label><Input type="number" min={1} value={f.daily_limit ?? ""} onChange={num("daily_limit")} placeholder="No limit" /></div>
          <div className="flex items-end justify-between pb-2"><Label htmlFor="t-active">Open for booking</Label><Switch id="t-active" checked={f.active ?? true} onCheckedChange={(v) => setF({ ...f, active: v })} /></div>
          <div className="col-span-2 flex items-end justify-between pb-2"><Label htmlFor="t-meet">Add a 3ʙɪ Meets video link to invites</Label><Switch id="t-meet" checked={f.add_meet_link ?? false} onCheckedChange={(v) => setF({ ...f, add_meet_link: v })} /></div>
          <div className="col-span-2"><Label>Questions for the guest (one per line, end with * if required)</Label><Textarea rows={3} value={qText} onChange={(e) => setQText(e.target.value)} placeholder={"Home address *\nNumber of bedrooms"} /></div>
        </form>
        <DialogFooter className="gap-2 sm:justify-between">
          {t.id ? <Button variant="ghost" className="text-destructive" onClick={remove}>Delete</Button> : <span />}
          <Button type="submit" form="type-form">Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Availability({ page }: { page: Page }) {
  const qc = useQueryClient();
  const key = ["availability_rules", page.id];
  const { data: rules = [] } = useQuery({ queryKey: key, queryFn: async () => (await supabase.from("availability_rules").select("*").eq("page_id", page.id)).data as Rule[] });
  const [off, setOff] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  async function add(row: Partial<Rule>) {
    const { error } = await supabase.from("availability_rules").insert({ owner_id: await uid(), page_id: page.id, ...row });
    if (error) toast.error(error.message.includes("availability_times") ? "End time must be after start time." : error.message);
    refresh();
  }
  async function update(id: string, row: Partial<Rule>) {
    const { error } = await supabase.from("availability_rules").update(row).eq("id", id);
    if (error) toast.error("End time must be after start time.");
    refresh();
  }
  async function del(id: string) { await supabase.from("availability_rules").delete().eq("id", id); refresh(); }
  const t = (s: string | null) => (s ?? "").slice(0, 5);
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Times are in {page.time_zone.replace(/_/g, " ")}. Visitors see them in their own time zone.</p>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {WEEKDAYS.map((name, wd) => {
          const list = rules.filter((r) => r.weekday === wd);
          return (
            <li key={wd} className="flex flex-wrap items-start gap-3 p-3">
              <div className="flex w-32 items-center gap-2 pt-2">
                <Switch checked={list.length > 0} aria-label={`Open on ${name}`} onCheckedChange={(v) => v ? add({ weekday: wd, start_time: "09:00", end_time: "17:00" }) : list.forEach((r) => del(r.id))} />
                <span className="text-sm font-medium">{name.slice(0, 3)}</span>
              </div>
              <div className="flex-1 space-y-2">
                {list.length === 0 && <div className="pt-2 text-sm text-muted-foreground">Closed</div>}
                {list.map((r) => (
                  <div key={r.id} className="flex items-center gap-2">
                    <Input type="time" className="w-32" defaultValue={t(r.start_time)} onBlur={(e) => e.target.value !== t(r.start_time) && update(r.id, { start_time: e.target.value })} aria-label="From" />
                    <span>–</span>
                    <Input type="time" className="w-32" defaultValue={t(r.end_time)} onBlur={(e) => e.target.value !== t(r.end_time) && update(r.id, { end_time: e.target.value })} aria-label="To" />
                    <Button variant="ghost" size="icon" aria-label="Remove hours" onClick={() => del(r.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                {list.length > 0 && <Button variant="link" size="sm" className="px-0" onClick={() => add({ weekday: wd, start_time: "18:00", end_time: "19:00" })}>+ Add hours</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="space-y-2">
        <h3 className="font-semibold">Days off</h3>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (off) { add({ on_date: off }); setOff(""); } }}>
          <Input type="date" value={off} onChange={(e) => setOff(e.target.value)} className="w-44" aria-label="Day off" />
          <Button type="submit" variant="outline">Add day off</Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {rules.filter((r) => r.on_date).sort((a, b) => a.on_date!.localeCompare(b.on_date!)).map((r) => (
            <span key={r.id} className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-sm">
              {format(new Date(`${r.on_date}T12:00`), "EEE, MMM d, yyyy")}
              <button onClick={() => del(r.id)} aria-label="Remove day off"><Trash2 className="h-3.5 w-3.5" /></button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function BookingsList({ page }: { page: Page }) {
  const qc = useQueryClient();
  const cancel = useServerFn(cancelBookingAsOwner);
  const move = useServerFn(rescheduleBookingAsOwner);
  const [past, setPast] = useState(false);
  const [moving, setMoving] = useState<Booking | null>(null);
  const [when, setWhen] = useState("");
  const { data: list = [] } = useQuery({
    queryKey: ["bookings", page.id, past],
    queryFn: async () => {
      const now = new Date().toISOString();
      const q = supabase.from("bookings").select("*").eq("page_id", page.id);
      return ((past ? await q.lt("start_at", now).order("start_at", { ascending: false }).limit(100) : await q.gte("start_at", now).order("start_at").limit(200)).data ?? []) as Booking[];
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["bookings", page.id] }); qc.invalidateQueries({ queryKey: ["calendar_events"] }); };
  async function doCancel(b: Booking) {
    const message = prompt(`Cancel ${b.guest_name}'s booking? They'll get an email. Add a note (optional):`);
    if (message === null) return;
    try { await cancel({ data: { id: b.id, message } }); toast.success("Booking cancelled"); refresh(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't cancel"); }
  }
  async function doMove() {
    if (!moving || !when) return;
    try { await move({ data: { id: moving.id, start: new Date(when).toISOString() } }); toast.success("Booking moved and guest emailed"); setMoving(null); refresh(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't reschedule"); }
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button size="sm" variant={past ? "outline" : "default"} onClick={() => setPast(false)}>Upcoming</Button>
        <Button size="sm" variant={past ? "default" : "outline"} onClick={() => setPast(true)}>Past</Button>
      </div>
      {list.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No {past ? "past" : "upcoming"} bookings.</p> : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {list.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className={`font-medium ${b.status === "cancelled" ? "line-through text-muted-foreground" : ""}`}>{format(new Date(b.start_at), "EEE, MMM d · h:mm a")} — {b.guest_name}</div>
                <div className="truncate text-sm text-muted-foreground">{b.guest_email}{b.guest_phone ? ` · ${b.guest_phone}` : ""}{b.status === "cancelled" ? " · cancelled" : ""}</div>
                {b.notes && <div className="mt-1 text-sm">{b.notes}</div>}
              </div>
              {!past && b.status === "confirmed" && (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setMoving(b); setWhen(format(new Date(b.start_at), "yyyy-MM-dd'T'HH:mm")); }}>Reschedule</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => doCancel(b)}>Cancel</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {moving && (
        <Dialog open onOpenChange={(o) => !o && setMoving(null)}>
          <DialogContent className="secure-electric secure-overlay">
            <DialogHeader><DialogTitle>Reschedule {moving.guest_name}</DialogTitle></DialogHeader>
            <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} aria-label="New time" />
            <p className="text-sm text-muted-foreground">The guest gets an email with the new time.</p>
            <DialogFooter><Button onClick={doMove}>Move booking</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
