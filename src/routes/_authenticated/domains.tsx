import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CheckCircle2, Copy, Loader2, Plus, RefreshCw, Trash2, Clock, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { addDomain, deleteDomain, verifyDomain } from "@/lib/mail.functions";
import { AppShell, useProfile } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/domains")({
  staticData: { sitemap: false },
  validateSearch: z.object({ d: z.string().optional() }),
  head: () => ({
    meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, 
      { title: "Domains — 3ʙɪ Mail" },
      { name: "description", content: "Connect your domain and create email addresses." },
      { property: "og:title", content: "Domains — 3ʙɪ Mail" },
      { property: "og:description", content: "Connect your domain and create email addresses." },
    ],
  }),
  component: () => (
    <AppShell>
      <DomainsPage />
    </AppShell>
  ),
});

type Rec = { record: string; name: string; type: string; value: string; priority?: number; status?: string };
type DomainRow = { id: string; name: string; status: string; records: Rec[] };

function statusLabel(s: string) {
  return (
    { verified: "Verified", failed: "Records not found", partially_failed: "Some records missing", pending: "Checking records", not_started: "Waiting for records", temporary_failure: "Temporary problem" } as Record<string, string>
  )[s] ?? s.replace(/_/g, " ");
}

function copy(v: string) {
  navigator.clipboard.writeText(v);
  toast.success("Copied");
}

function DomainsPage() {
  const qc = useQueryClient();
  const add = useServerFn(addDomain);
  const { d: selectedId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const { data: domains = [], isLoading } = useQuery({
    queryKey: ["domains"],
    queryFn: async () => {
      const { data, error } = await supabase.from("domains").select("id,name,status,records,mailboxes(count)").order("created_at");
      if (error) throw error;
      return data as unknown as (DomainRow & { mailboxes: { count: number }[] })[];
    },
  });
  const current = domains.find((d) => d.id === selectedId) ?? domains[0];
  const showDetail = !!selectedId && !!current;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const r = await add({ data: { name } });
      setName("");
      setShowAdd(false);
      await qc.invalidateQueries({ queryKey: ["domains"] });
      navigate({ search: { d: r.id } });
      toast.success("Domain added — now add the records shown.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  }

  const addForm = (
    <form onSubmit={submit} className="space-y-2">
      <Input autoFocus placeholder="yourdomain.com or mail.yourdomain.com" value={name} onChange={(e) => setName(e.target.value)} />
      <Button type="submit" className="w-full" disabled={adding || !name}>
        {adding ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Plus className="mr-1 h-4 w-4" />} Add domain
      </Button>
      <p className="text-xs text-muted-foreground">Already get mail on this domain elsewhere? Use a subdomain like mail.yourdomain.com.</p>
    </form>
  );

  return (
    <div className="flex min-w-0 flex-1 overflow-hidden">
      <aside className={`app-panel ${showDetail ? "hidden md:flex" : "flex"} w-full flex-col overflow-y-auto border-r border-border p-4 pb-[max(6rem,env(safe-area-inset-bottom))] md:w-72 md:shrink-0 lg:pb-4`}>
        <h1 className="font-display text-xl font-semibold">Domains</h1>
        <p className="mb-4 text-xs text-muted-foreground">{domains.length} connected</p>
        <Button variant={showAdd ? "secondary" : "default"} className="mb-4 h-11 justify-start gap-2 md:h-9" onClick={() => setShowAdd((v) => !v)}>
          <Plus className="h-4 w-4" /> Add another domain
        </Button>
        {(showAdd || (!isLoading && domains.length === 0)) && <div className="mb-4">{addForm}</div>}
        {isLoading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
        <div className="space-y-1">
          {domains.map((d) => {
            const v = d.status === "verified";
            return (
              <button
                key={d.id}
                onClick={() => navigate({ search: { d: d.id } })}
                aria-current={current?.id === d.id ? "true" : undefined}
                className={`min-h-11 w-full rounded-md border border-transparent px-3 py-2 text-left transition-colors hover:border-primary/15 hover:bg-accent ${current?.id === d.id ? "md:border-primary/20 md:bg-primary/10" : ""}`}
              >
                <div className="truncate text-sm font-semibold">{d.name}</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`h-2 w-2 rounded-full ${v ? "bg-primary" : "bg-muted-foreground"}`} />
                  {statusLabel(d.status)} · {d.mailboxes?.[0]?.count ?? 0} addresses
                </div>
              </button>
            );
          })}
        </div>
      </aside>
      <div className={`app-workspace ${showDetail ? "block" : "hidden md:block"} min-w-0 flex-1 overflow-y-auto p-3 pb-[max(6rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8`}>
        {showDetail && (
          <Button variant="ghost" className="mb-2 h-11 gap-1 px-2 md:hidden" onClick={() => navigate({ search: {} })}>
            <ArrowLeft className="h-4 w-4" /> All domains
          </Button>
        )}
        {current ? (
          <DomainCard key={current.id} d={current} />
        ) : (
          !isLoading && <p className="text-muted-foreground">Add a domain on the left to get started.</p>
        )}
      </div>
    </div>
  );
}

function DomainCard({ d }: { d: DomainRow }) {
  const qc = useQueryClient();
  const verify = useServerFn(verifyDomain);
  const del = useServerFn(deleteDomain);
  const [checking, setChecking] = useState(false);
  const [local, setLocal] = useState("");
  const [display, setDisplay] = useState("");
  const verified = d.status === "verified";
  const { data: profile } = useProfile();
  async function makeDefault(id: string) {
    if (!profile) return;
    const { error } = await supabase.from("profiles").update({ default_mailbox_id: id }).eq("id", profile.id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Default sending address updated");
  }

  const { data: boxes = [] } = useQuery({
    queryKey: ["mailboxes", d.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("mailboxes").select("id,address,display_name").eq("domain_id", d.id).order("address");
      if (error) throw error;
      return data;
    },
  });

  async function check() {
    setChecking(true);
    try {
      const r = await verify({ data: { id: d.id } });
      toast[r.status === "verified" ? "success" : "message"](
        r.status === "verified" ? "Domain verified!" : "Not verified yet — records can take a while to update.",
      );
      qc.invalidateQueries({ queryKey: ["domains"] });
      qc.invalidateQueries({ queryKey: ["mailboxes"] });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setChecking(false);
    }
  }

  async function addBox(e: React.FormEvent) {
    e.preventDefault();
    const l = local.trim().toLowerCase();
    if (!/^[a-z0-9._+-]+$/.test(l)) return void toast.error("Use letters, numbers, dots, dashes or underscores.");
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("mailboxes").insert({
      owner_id: u.user!.id,
      domain_id: d.id,
      address: `${l}@${d.name}`,
      display_name: display.trim() || null,
    });
    if (error) return void toast.error(error.code === "23505" ? "That address already exists." : error.message);
    setLocal("");
    setDisplay("");
    qc.invalidateQueries({ queryKey: ["mailboxes"] });
    qc.invalidateQueries({ queryKey: ["domains"] });
  }

  async function removeBox(id: string) {
    const { error } = await supabase.from("mailboxes").delete().eq("id", id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["mailboxes"] });
  }

  return (
    <div className="app-card rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-border p-4 sm:p-5">
        <h2 className="min-w-0 break-all font-display text-lg font-semibold">{d.name}</h2>
        <Badge variant={verified ? "default" : d.status.includes("failed") ? "destructive" : "secondary"}>{statusLabel(d.status)}</Badge>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" onClick={check} disabled={checking}>
            {checking ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-1 h-4 w-4" />} Check records
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Remove domain"
            aria-label="Remove domain"
            onClick={async () => {
              if (!confirm(`Remove ${d.name} and all its addresses?`)) return;
              try {
                await del({ data: { id: d.id } });
                qc.invalidateQueries({ queryKey: ["domains"] });
                qc.invalidateQueries({ queryKey: ["mailboxes"] });
              } catch (e: any) {
                toast.error(e.message);
              }
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="p-4 sm:p-5">
        <h3 className="mb-2 text-sm font-semibold">Records to add at your domain provider</h3>
        {d.status.includes("failed") && (
          <p className="mb-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {d.status === "failed" ? "None of the records were found." : "Some records weren't found."} Add the rows marked with a clock at your domain provider exactly as shown, then click Check records.
          </p>
        )}
        <ul className="space-y-3 md:hidden">
          {d.records.map((r, i) => (
            <li key={i} className="rounded-lg border border-border p-3 text-sm">
              <div className="mb-2 flex items-center gap-2">
                <span className="font-semibold">{r.record}</span>
                <span className="rounded bg-muted px-1.5 font-mono text-xs">{r.type}</span>
                {r.priority != null && <span className="text-xs text-muted-foreground">Priority {r.priority}</span>}
                <span className="ml-auto">
                  {r.status === "verified" ? <CheckCircle2 className="h-4 w-4 text-primary" aria-label="Found" /> : <Clock className="h-4 w-4 text-muted-foreground" aria-label="Not found yet" />}
                </span>
              </div>
              {(["name", "value"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => copy(r[k])}
                  aria-label={`Copy ${k}`}
                  className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-md bg-muted px-3 py-2 text-left"
                >
                  <span className="w-12 shrink-0 text-xs uppercase text-muted-foreground">{k}</span>
                  <span className="min-w-0 flex-1 break-all font-mono text-xs">{r[k]}</span>
                  <Copy className="h-4 w-4 shrink-0 text-primary" />
                </button>
              ))}
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2 pr-3">Purpose</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Value</th>
              <th className="py-2 pr-3">Priority</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {d.records.map((r, i) => (
              <tr key={i} className="border-t border-border align-top">
                <td className="py-2 pr-3">{r.record}</td>
                <td className="py-2 pr-3 font-mono">{r.type}</td>
                <td className="py-2 pr-3">
                  <button className="flex items-center gap-1 font-mono hover:text-primary" onClick={() => copy(r.name)}>
                    {r.name} <Copy className="h-3 w-3" />
                  </button>
                </td>
                <td className="max-w-xs py-2 pr-3">
                  <button className="flex items-start gap-1 break-all text-left font-mono hover:text-primary" onClick={() => copy(r.value)}>
                    {r.value} <Copy className="mt-1 h-3 w-3 shrink-0" />
                  </button>
                </td>
                <td className="py-2 pr-3">{r.priority ?? "—"}</td>
                <td className="py-2">
                  {r.status === "verified" ? (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  ) : (
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
      <div className="border-t border-border p-5">
        <h3 className="mb-3 text-sm font-semibold">Addresses</h3>
        <div className="space-y-2">
          {boxes.map((b) => (
            <div key={b.id} className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
              <span className="font-mono">{b.address}</span>
              {b.display_name && <span className="text-muted-foreground">({b.display_name})</span>}
              {profile?.default_mailbox_id === b.id ? (
                <span className="ml-2 flex items-center gap-1 text-xs text-primary"><Star className="h-3 w-3 fill-current" /> Default</span>
              ) : (
                <button className="ml-2 text-xs text-muted-foreground hover:text-primary" onClick={() => makeDefault(b.id)}>
                  Make default
                </button>
              )}
              <button className="ml-auto text-muted-foreground hover:text-destructive" onClick={() => removeBox(b.id)} aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addBox} className="mt-3 flex flex-wrap gap-2">
          <div className="flex min-w-[220px] flex-1 items-center rounded-md border border-input">
            <input className="h-9 flex-1 bg-transparent px-3 text-sm outline-none" placeholder="you" value={local} onChange={(e) => setLocal(e.target.value)} />
            <span className="pr-3 text-sm text-muted-foreground">@{d.name}</span>
          </div>
          <Input className="w-48" placeholder="Display name" value={display} onChange={(e) => setDisplay(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={!local}>
            Add address
          </Button>
        </form>
        {!verified && <p className="mt-2 text-xs text-muted-foreground">You can create addresses now; sending starts once the domain is verified.</p>}
      </div>
      <AliasSection d={d} />
    </div>
  );
}

function AliasSection({ d }: { d: { id: string; name: string } }) {
  const qc = useQueryClient();
  const [local, setLocal] = useState("");
  const [target, setTarget] = useState("");
  const { data: allBoxes = [] } = useQuery({
    queryKey: ["mailboxes", "all-for-alias"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mailboxes").select("id,address").order("address");
      if (error) throw error;
      return data;
    },
  });
  const { data: aliases = [] } = useQuery({
    queryKey: ["aliases", d.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mailbox_aliases")
        .select("id,address,mailboxes(address)")
        .eq("domain_id", d.id)
        .order("address");
      if (error) throw error;
      return data as unknown as { id: string; address: string; mailboxes: { address: string } | null }[];
    },
  });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const l = local.trim().toLowerCase();
    const mb = target || allBoxes[0]?.id;
    if (!/^[a-z0-9._+-]+$/.test(l)) return void toast.error("Use letters, numbers, dots, dashes or underscores.");
    if (!mb) return void toast.error("Create an address first, then add aliases for it.");
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("mailbox_aliases").insert({
      owner_id: u.user!.id,
      mailbox_id: mb,
      domain_id: d.id,
      address: `${l}@${d.name}`,
    });
    if (error) return void toast.error(error.code === "23505" ? "That address is already in use." : error.message);
    setLocal("");
    toast.success("Alias added");
    qc.invalidateQueries({ queryKey: ["aliases"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("mailbox_aliases").delete().eq("id", id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["aliases"] });
  }

  return (
    <div className="border-t border-border p-5">
      <h3 className="text-sm font-semibold">Aliases</h3>
      <p className="mb-3 text-xs text-muted-foreground">Extra addresses that deliver into an existing inbox — no separate account needed.</p>
      <div className="space-y-2">
        {aliases.map((a) => (
          <div key={a.id} className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
            <span className="font-mono">{a.address}</span>
            <span className="text-muted-foreground">→ {a.mailboxes?.address ?? "?"}</span>
            <button className="ml-auto text-muted-foreground hover:text-destructive" onClick={() => remove(a.id)} aria-label="Remove alias">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={add} className="mt-3 flex flex-wrap gap-2">
        <div className="flex min-w-[200px] flex-1 items-center rounded-md border border-input">
          <input className="h-9 flex-1 bg-transparent px-3 text-sm outline-none" placeholder="sales" value={local} onChange={(e) => setLocal(e.target.value)} aria-label="Alias name" />
          <span className="pr-3 text-sm text-muted-foreground">@{d.name}</span>
        </div>
        <select
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          value={target || allBoxes[0]?.id || ""}
          onChange={(e) => setTarget(e.target.value)}
          aria-label="Deliver to"
        >
          {allBoxes.length === 0 && <option value="">No addresses yet</option>}
          {allBoxes.map((b) => (
            <option key={b.id} value={b.id}>Deliver to {b.address}</option>
          ))}
        </select>
        <Button type="submit" variant="secondary" disabled={!local || allBoxes.length === 0}>
          Add alias
        </Button>
      </form>
    </div>
  );
}
