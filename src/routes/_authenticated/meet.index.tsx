import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { createMeeting, ensurePersonalRoom, listMeetings, updateMeeting } from "@/lib/meet.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { AppShell } from "@/components/mail/AppShell";
import { Copy, Link2, Radio, Users, Video } from "lucide-react";

const TITLE = "3ʙɪ Meets";
const DESC = "Start or schedule a video meeting, manage your personal room and find your recordings and AI notes.";

export const Route = createFileRoute("/_authenticated/meet/")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ name: "twitter:card", content: "summary" }, 
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MeetDashboard,
});

function fmtLink(path: string) {
  return `${window.location.origin}${path}`;
}

function MeetDashboard() {
  const dataFn = useServerFn(listMeetings);
  const createFn = useServerFn(createMeeting);
  const personalFn = useServerFn(ensurePersonalRoom);
  const updateFn = useServerFn(updateMeeting);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [newTitle, setNewTitle] = useState("");
  const [when, setWhen] = useState("");
  const [error, setError] = useState("");

  const { data } = useQuery({ queryKey: ["meets"], queryFn: () => dataFn() });
  const { data: room } = useQuery({ queryKey: ["meets", "room"], queryFn: () => personalFn() });

  const start = async (title: string | null) => {
    try {
      const m = await createFn({ data: { title: title ?? "Instant meeting" } });
      await qc.invalidateQueries({ queryKey: ["meets"] });
      navigate({ to: "/m/$code", params: { code: m.code } });
    } catch (e: any) { setError(e.message ?? "Could not start the meeting."); }
  };

  const schedule = async () => {
    if (!when) return setError("Pick a date and time first.");
    const startAt = new Date(when);
    try {
      await createFn({ data: { title: newTitle.trim() || "Scheduled meeting", scheduled_at: startAt.toISOString(), scheduled_end: new Date(+startAt + 30 * 60_000).toISOString() } });
      setNewTitle(""); setWhen(""); setError("");
      qc.invalidateQueries({ queryKey: ["meets"] });
    } catch (e: any) { setError(e.message ?? "Could not schedule."); }
  };

  const now = Date.now();
  const upcoming = (data?.meetings ?? []).filter((m: any) => m.scheduled_at && +new Date(m.scheduled_at) > now);
  const recent = (data?.meetings ?? []).filter((m: any) => !m.scheduled_at || +new Date(m.scheduled_at) <= now);

  return (
    <AppShell>
    <div className="app-workspace h-full overflow-y-auto"><div className="mx-auto w-full max-w-3xl space-y-6 p-4 pb-[max(6rem,env(safe-area-inset-bottom))] md:p-8 lg:pb-8">
      <header>
        <h1 className="text-2xl font-semibold">Meets</h1>
        <p className="text-sm text-muted-foreground">Video meetings on your own links.</p>
      </header>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <section className="flex flex-col sm:flex-row gap-3">
        <Button size="lg" className="h-12 sm:flex-1" onClick={() => start(null)}><Video className="h-5 w-5" /> Start instant meeting</Button>
        <Button size="lg" variant="outline" className="h-12 sm:flex-1" disabled={!room} onClick={() => room && navigate({ to: "/r/$slug", params: { slug: room.slug } })}><Users className="h-5 w-5" /> Personal room</Button>
      </section>
      <div className="text-sm space-y-1">
        {room && (
          <div className="app-card flex items-center gap-2 rounded-lg border border-border p-3">
            <Link2 className="h-4 w-4 text-primary shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">Your personal room</p>
              <p className="text-xs text-muted-foreground truncate">{fmtLink(`/r/${room.slug}`)}</p>
            </div>
            <Button variant="ghost" size="icon" title="Copy link" onClick={() => { navigator.clipboard.writeText(fmtLink(`/r/${room.slug}`)); }}>
              <Copy className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-1.5 pl-2">
              <span className="text-xs text-muted-foreground hidden sm:inline">Waiting room</span>
              <Switch checked={room.waiting_room} onCheckedChange={(v) => updateFn({ data: { id: room.id, waiting_room: v } } as any).then(() => qc.invalidateQueries({ queryKey: ["meets", "room"] }))} />
            </div>
          </div>
        )}
      </div>

      <section className="space-y-2">
        <h2 className="font-semibold">Schedule a meeting</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input placeholder="Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="sm:w-56" />
          <Button onClick={schedule}>Schedule</Button>
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Upcoming</h2>
          {upcoming.map((m: any) => (
            <Card key={m.id} className="app-card"><CardContent className="flex items-center gap-3 p-3">
              <Users className="h-4 w-4 text-primary shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.title}</p>
                <p className="text-xs text-muted-foreground">{new Date(m.scheduled_at).toLocaleString("en-US")} · {fmtLink(`/m/${m.code}`)}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(fmtLink(`/m/${m.code}`))}><Copy className="h-4 w-4" /></Button>
              <Button size="sm" onClick={() => navigate({ to: "/m/$code", params: { code: m.code } })}>Join</Button>
            </CardContent></Card>
          ))}
        </section>
      )}

      {recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Recent meetings</h2>
          {recent.map((m: any) => (
            <Card key={m.id} className="app-card"><CardContent className="flex items-center gap-3 p-3">
              <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.title}</p>
                <p className="text-xs text-muted-foreground truncate">{fmtLink(`/m/${m.code}`)}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(fmtLink(`/m/${m.code}`))}><Copy className="h-4 w-4" /></Button>
            </CardContent></Card>
          ))}
        </section>
      )}

      {(data?.recordings ?? []).length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Recordings & notes</h2>
          {data!.recordings.map((r: any) => (
            <Card key={r.id} className="app-card"><CardContent className="flex items-center gap-3 p-3">
              <Radio className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{new Date(r.started_at).toLocaleString("en-US")}</p>
                <p className="text-xs text-muted-foreground">
                  {r.status === "copied" ? "Saved to Drive → Meet Recordings" : r.status === "active" ? "Recording now…"
                    : r.status === "rejected" ? "Not saved — over the recording limit" : r.status === "failed" ? "Couldn't be saved" : "Processing…"}
                </p>
              </div>
              {r.drive_item_id && <Button size="sm" variant="outline" asChild><Link to="/drive">Open</Link></Button>}
            </CardContent></Card>
          ))}
        </section>
      )}
    </div></div>
    </AppShell>
  );
}
