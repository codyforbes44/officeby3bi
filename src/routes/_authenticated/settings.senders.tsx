import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellOff, Loader2, ShieldBan, ShieldCheck, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { unsubscribe } from "@/lib/mail.functions";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/settings/senders")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, 
      { title: "Spam & senders — 3ʙɪ Mail" },
      { name: "description", content: "Manage blocked and trusted senders and unsubscribe from newsletters." },
      { property: "og:title", content: "Spam & senders — 3ʙɪ Mail" },
      { property: "og:description", content: "Manage blocked and trusted senders and unsubscribe from newsletters." },
    ],
  }),
  component: () => (
    <AppShell>
      <SendersPage />
    </AppShell>
  ),
});

type Rule = { id: string; pattern: string; kind: "block" | "allow"; created_at: string };
const patternRe = /^(@[a-z0-9.-]+\.[a-z]{2,}|[^\s@]+@[a-z0-9.-]+\.[a-z]{2,})$/;

function SendersPage() {
  return (
    <div className="app-workspace h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-10 px-4 py-6 pb-[max(6rem,env(safe-area-inset-bottom))] sm:px-6 lg:pb-6">
        <h1 className="font-display text-2xl font-semibold">Spam & senders</h1>
        <Rules kind="block" />
        <Rules kind="allow" />
        <Subscriptions />
      </div>
    </div>
  );
}

function Rules({ kind }: { kind: "block" | "allow" }) {
  const qc = useQueryClient();
  const [value, setValue] = useState("");
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ["sender_rules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("sender_rules").select("id,pattern,kind,created_at").order("pattern");
      if (error) throw error;
      return data as Rule[];
    },
  });
  const list = rules.filter((r) => r.kind === kind);
  const title = kind === "block" ? "Blocked senders" : "Trusted senders";
  const help = kind === "block" ? "Mail from these goes straight to Spam." : "Mail from these always reaches your Inbox.";

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const p = value.trim().toLowerCase();
    if (!patternRe.test(p)) return void toast.error("Enter an email address or @domain.com");
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    await supabase.from("sender_rules").delete().eq("pattern", p);
    const { error } = await supabase.from("sender_rules").insert({ owner_id: u.user.id, pattern: p, kind });
    if (error) return void toast.error(error.message);
    setValue("");
    qc.invalidateQueries({ queryKey: ["sender_rules"] });
  }
  async function remove(id: string) {
    const { error } = await supabase.from("sender_rules").delete().eq("id", id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["sender_rules"] });
  }

  return (
    <section aria-labelledby={`h-${kind}`}>
      <h2 id={`h-${kind}`} className="flex items-center gap-2 font-display text-lg font-semibold">
        {kind === "block" ? <ShieldBan className="h-5 w-5 text-destructive" aria-hidden /> : <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />}
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{help}</p>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="name@example.com or @example.com" aria-label={`Add ${kind === "block" ? "blocked" : "trusted"} sender`} className="h-11 md:h-10" />
        <Button type="submit" className="h-11 md:h-10">Add</Button>
      </form>
      {isLoading ? (
        <Loader2 className="mt-4 h-5 w-5 animate-spin text-muted-foreground" />
      ) : list.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">None yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
          {list.map((r) => (
            <li key={r.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="mr-auto break-all">{r.pattern}</span>
              <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label={`Remove ${r.pattern}`} onClick={() => remove(r.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type SubRow = { id: string; from_address: string; from_name: string | null; list_id: string | null; created_at: string; unsubscribed_at: string | null };

function Subscriptions() {
  const qc = useQueryClient();
  const unsubFn = useServerFn(unsubscribe);
  const [busy, setBusy] = useState<string | null>(null);
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emails")
        .select("id,from_address,from_name,list_id,created_at,unsubscribed_at")
        .not("list_unsubscribe", "is", null)
        .neq("folder", "spam")
        .order("created_at", { ascending: false })
        .limit(2000);
      if (error) throw error;
      return data as SubRow[];
    },
  });
  const groups = useMemo(() => {
    const m = new Map<string, { key: string; name: string; address: string; latest: SubRow; count: number; unsubscribed: string | null }>();
    for (const r of rows) {
      const key = r.list_id ?? r.from_address;
      const g = m.get(key);
      if (g) {
        g.count++;
        if (!g.unsubscribed && r.unsubscribed_at) g.unsubscribed = r.unsubscribed_at;
      } else m.set(key, { key, name: r.from_name || r.from_address, address: r.from_address, latest: r, count: 1, unsubscribed: r.unsubscribed_at });
    }
    return [...m.values()];
  }, [rows]);

  async function unsub(g: (typeof groups)[number]) {
    setBusy(g.key);
    try {
      const r = await unsubFn({ data: { emailId: g.latest.id } });
      if (r.method === "link" && r.url) {
        // The address comes from the sender, so it is shown first and only opened when the user chooses to.
        const target = r.url;
        let host = "the sender's website";
        try { host = new URL(target).hostname; } catch { /* keep the generic label */ }
        toast("This sender finishes unsubscribing on their own page.", {
          description: `It opens ${host} in a new tab.`,
          duration: 20000,
          action: { label: "Open page", onClick: () => window.open(target, "_blank", "noopener,noreferrer") },
        });
      } else toast.success(r.method === "one_click" ? `Unsubscribed from ${g.name}` : `Unsubscribe request sent to ${g.name}`);
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
      qc.invalidateQueries({ queryKey: ["emails"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't unsubscribe");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="h-subs">
      <h2 id="h-subs" className="flex items-center gap-2 font-display text-lg font-semibold">
        <BellOff className="h-5 w-5 text-muted-foreground" aria-hidden /> Subscriptions
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Newsletters and mailing lists that have emailed you.</p>
      {isLoading ? (
        <Loader2 className="mt-4 h-5 w-5 animate-spin text-muted-foreground" />
      ) : groups.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No newsletters yet. They'll show up here as they arrive.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
          {groups.map((g) => (
            <li key={g.key} className="flex flex-wrap items-center gap-2 px-3 py-3 text-sm">
              <div className="mr-auto min-w-0">
                <div className="truncate font-medium">{g.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {g.address} · {g.count} email{g.count === 1 ? "" : "s"} · latest {new Date(g.latest.created_at).toLocaleDateString()}
                </div>
              </div>
              {g.unsubscribed ? (
                <Badge variant="outline">Unsubscribed</Badge>
              ) : (
                <Button size="sm" variant="outline" className="h-11 md:h-9" disabled={busy === g.key} onClick={() => unsub(g)}>
                  {busy === g.key && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} Unsubscribe
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
