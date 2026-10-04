import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Copy, Loader2, Plus, RefreshCw, Trash2, Clock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { addDomain, deleteDomain, verifyDomain } from "@/lib/mail.functions";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/domains")({
  head: () => ({
    meta: [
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

function copy(v: string) {
  navigator.clipboard.writeText(v);
  toast.success("Copied");
}

function DomainsPage() {
  const qc = useQueryClient();
  const add = useServerFn(addDomain);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  const { data: domains = [], isLoading } = useQuery({
    queryKey: ["domains"],
    queryFn: async () => {
      const { data, error } = await supabase.from("domains").select("id,name,status,records").order("created_at");
      if (error) throw error;
      return data as unknown as DomainRow[];
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      await add({ data: { name } });
      setName("");
      qc.invalidateQueries({ queryKey: ["domains"] });
      toast.success("Domain added — now add the records below.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl p-8">
        <h1 className="font-display text-3xl font-semibold">Domains & addresses</h1>
        <p className="mt-1 text-muted-foreground">
          Add a domain you own, copy the records into your domain provider, then create addresses to send and receive mail.
        </p>
        <form onSubmit={submit} className="mt-6 flex gap-2">
          <Input placeholder="yourdomain.com or mail.yourdomain.com" value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={adding || !name}>
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="mr-1 h-4 w-4" />} Add domain
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          Tip: if this domain already receives mail elsewhere, use a subdomain like mail.yourdomain.com so existing mail isn't affected.
        </p>
        <div className="mt-8 space-y-6">
          {isLoading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
          {domains.map((d) => (
            <DomainCard key={d.id} d={d} />
          ))}
        </div>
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
  }

  async function removeBox(id: string) {
    const { error } = await supabase.from("mailboxes").delete().eq("id", id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["mailboxes"] });
  }

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-3 border-b border-border p-5">
        <h2 className="font-display text-lg font-semibold">{d.name}</h2>
        <Badge variant={verified ? "default" : "secondary"}>{verified ? "Verified" : d.status.replace(/_/g, " ")}</Badge>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" onClick={check} disabled={checking}>
            {checking ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-1 h-4 w-4" />} Check records
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Remove domain"
            onClick={async () => {
              if (!confirm(`Remove ${d.name} and all its addresses?`)) return;
              try {
                await del({ data: { id: d.id } });
                qc.invalidateQueries({ queryKey: ["domains"] });
              } catch (e: any) {
                toast.error(e.message);
              }
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto p-5">
        <h3 className="mb-2 text-sm font-semibold">Records to add at your domain provider</h3>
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
      <div className="border-t border-border p-5">
        <h3 className="mb-3 text-sm font-semibold">Addresses</h3>
        <div className="space-y-2">
          {boxes.map((b) => (
            <div key={b.id} className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
              <span className="font-mono">{b.address}</span>
              {b.display_name && <span className="text-muted-foreground">({b.display_name})</span>}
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
    </div>
  );
}
