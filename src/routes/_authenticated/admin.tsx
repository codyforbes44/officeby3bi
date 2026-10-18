import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw, ShieldCheck, Trash2, Ban, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  adminDeleteMailbox, adminDeleteUser, adminListDomains, adminListEmails, adminListMailboxes,
  adminListUsers, adminOverview, adminRecheckDomain, adminResendStatus, adminSetBanned, adminSetRole, isAdmin,
} from "@/lib/admin.functions";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "domains", label: "Domains" },
  { id: "addresses", label: "Addresses & aliases" },
  { id: "emails", label: "Email activity" },
  { id: "resend", label: "Delivery service" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  validateSearch: z.object({ tab: z.enum(["overview", "users", "domains", "addresses", "emails", "resend"]).optional() }),
  head: () => ({
    meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, 
      { title: "Admin — 3ʙɪ" },
      { name: "description", content: "Manage users, domains, addresses and delivery across 3ʙɪ." },
      { property: "og:title", content: "Admin — 3ʙɪ" },
      { property: "og:description", content: "Manage users, domains, addresses and delivery across 3ʙɪ." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AppShell>
      <AdminPage />
    </AppShell>
  ),
});

function fmt(d?: string | null) {
  return d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";
}

function useAct() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(ok);
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

function AdminPage() {
  const { tab = "overview" } = Route.useSearch();
  const check = useServerFn(isAdmin);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "me"], queryFn: () => check() });

  if (isLoading) return <div className="grid h-full place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (!data?.admin)
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <h1 className="font-display text-2xl font-semibold">Admins only</h1>
          <p className="mt-2 text-muted-foreground">You don't have access to this page.</p>
          <Button asChild className="mt-4"><Link to="/mail/$folder" params={{ folder: "inbox" }}>Back to inbox</Link></Button>
        </div>
      </div>
    );

  return (
    <div className="app-workspace h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 pb-[max(6rem,env(safe-area-inset-bottom))] sm:px-6 lg:pb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" aria-hidden />
          <h1 className="font-display text-2xl font-semibold">Admin</h1>
        </div>
        <nav aria-label="Admin sections" className="-mx-4 mt-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {TABS.map((t) => (
            <Link
              key={t.id}
              to="/admin"
              search={{ tab: t.id }}
              className={`min-h-11 shrink-0 rounded-md px-3 py-2.5 text-sm ${tab === t.id ? "bg-primary text-primary-foreground font-semibold" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6">
          {tab === "overview" && <Overview />}
          {tab === "users" && <Users />}
          {tab === "domains" && <Domains />}
          {tab === "addresses" && <Addresses />}
          {tab === "emails" && <Emails />}
          {tab === "resend" && <Resend />}
        </div>
      </div>
    </div>
  );
}

function Loading() {
  return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
}
function ErrorBox({ error }: { error: unknown }) {
  return <p className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">{error instanceof Error ? error.message : "Couldn't load this section."}</p>;
}
function TableWrap({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="app-card overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
      {empty && <p className="p-6 text-center text-sm text-muted-foreground">Nothing here yet.</p>}
    </div>
  );
}
const statusVariant = (s: string) => (s === "verified" ? "default" : s === "partially_verified" ? "secondary" : "outline") as "default" | "secondary" | "outline";

function Overview() {
  const fn = useServerFn(adminOverview);
  const { data, isLoading, error } = useQuery({ queryKey: ["admin", "overview"], queryFn: () => fn() });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox error={error} />;
  const stats: [string, number, Tab][] = [
    ["Users", data.users, "users"],
    ["Domains", data.domains, "domains"],
    ["Domains that can send", data.verifiedDomains, "domains"],
    ["Addresses", data.mailboxes, "addresses"],
    ["Aliases", data.aliases, "addresses"],
    ["Emails stored", data.emails, "emails"],
    ["Received (7 days)", data.received7d, "emails"],
    ["Sent (7 days)", data.sent7d, "emails"],
    ["Bounced / failed", data.bounced, "emails"],
    ["Attachments", data.attachments, "emails"],
    ["Gmail connections", data.gmailConnections, "users"],
    ["Spam caught", data.spam, "emails"],
    ["Unsubscribed emails", data.unsubscribed, "emails"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {stats.map(([label, n, tab]) => (
        <Link key={label} to="/admin" search={{ tab }} className="app-card rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/60">
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="mt-1 font-display text-3xl font-semibold">{n}</div>
        </Link>
      ))}
    </div>
  );
}

function Users() {
  const list = useServerFn(adminListUsers);
  const setRole = useServerFn(adminSetRole);
  const setBanned = useServerFn(adminSetBanned);
  const del = useServerFn(adminDeleteUser);
  const { busy, run } = useAct();
  const [q, setQ] = useState("");
  const { data, isLoading, error } = useQuery({ queryKey: ["admin", "users"], queryFn: () => list() });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox error={error} />;
  const rows = data.filter((u) => u.email.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <Input placeholder="Search by email" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" aria-label="Search users" />
      <TableWrap head={["User", "Sign-in", "Joined", "Last sign-in", "Domains", "Addresses", "Actions"]} empty={!rows.length}>
        {rows.map((u) => (
          <tr key={u.id}>
            <td className="px-3 py-2">
              <div className="font-medium">{u.email}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {u.admin && <Badge>Admin</Badge>}
                {u.banned && <Badge variant="destructive">Suspended</Badge>}
                {u.gmail && <Badge variant="outline">Gmail</Badge>}
              </div>
            </td>
            <td className="px-3 py-2 capitalize">{u.provider}</td>
            <td className="px-3 py-2">{fmt(u.created_at)}</td>
            <td className="px-3 py-2">{fmt(u.last_sign_in_at)}</td>
            <td className="px-3 py-2">{u.domains}</td>
            <td className="px-3 py-2">{u.mailboxes}</td>
            <td className="px-3 py-2">
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="outline" disabled={busy === u.id + "r"}
                  onClick={() => run(u.id + "r", () => setRole({ data: { userId: u.id, admin: !u.admin } }), u.admin ? "Admin removed" : "Made admin")}>
                  <ShieldCheck className="h-4 w-4" /> {u.admin ? "Remove admin" : "Make admin"}
                </Button>
                <Button size="sm" variant="outline" disabled={busy === u.id + "b"}
                  onClick={() => run(u.id + "b", () => setBanned({ data: { userId: u.id, banned: !u.banned } }), u.banned ? "User restored" : "User suspended")}>
                  {u.banned ? <Undo2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />} {u.banned ? "Restore" : "Suspend"}
                </Button>
                <Button size="sm" variant="destructive" disabled={busy === u.id + "d"}
                  onClick={() => {
                    if (confirm(`Delete ${u.email} and all their domains, addresses and email? This can't be undone.`))
                      run(u.id + "d", () => del({ data: { userId: u.id } }), "User deleted");
                  }}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </TableWrap>
    </div>
  );
}

function Domains() {
  const list = useServerFn(adminListDomains);
  const recheck = useServerFn(adminRecheckDomain);
  const { busy, run } = useAct();
  const { data, isLoading, error } = useQuery({ queryKey: ["admin", "domains"], queryFn: () => list() });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox error={error} />;
  return (
    <TableWrap head={["Domain", "Status", "Owner", "Addresses", "Added", ""]} empty={!data.length}>
      {data.map((d: any) => (
        <tr key={d.id}>
          <td className="px-3 py-2 font-medium">{d.name}</td>
          <td className="px-3 py-2"><Badge variant={statusVariant(d.status)}>{d.status.replace("_", " ")}</Badge></td>
          <td className="px-3 py-2">{d.owner}</td>
          <td className="px-3 py-2">{d.mailboxes}</td>
          <td className="px-3 py-2">{fmt(d.created_at)}</td>
          <td className="px-3 py-2">
            <Button size="sm" variant="outline" disabled={busy === d.id || !d.provider_id}
              onClick={() => run(d.id, () => recheck({ data: { id: d.id } }), "Records checked")}>
              {busy === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Check records
            </Button>
          </td>
        </tr>
      ))}
    </TableWrap>
  );
}

function Addresses() {
  const list = useServerFn(adminListMailboxes);
  const del = useServerFn(adminDeleteMailbox);
  const { busy, run } = useAct();
  const { data, isLoading, error } = useQuery({ queryKey: ["admin", "mailboxes"], queryFn: () => list() });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox error={error} />;
  const remove = (id: string, kind: "mailbox" | "alias", label: string) => {
    if (confirm(`Remove ${label}? Existing email is kept.`)) run(id, () => del({ data: { id, kind } }), "Removed");
  };
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">Addresses</h2>
        <TableWrap head={["Address", "Name", "Domain status", "Owner", "Created", ""]} empty={!data.mailboxes.length}>
          {data.mailboxes.map((m: any) => (
            <tr key={m.id}>
              <td className="px-3 py-2 font-medium">{m.address}</td>
              <td className="px-3 py-2">{m.display_name ?? "—"}</td>
              <td className="px-3 py-2">{m.domains && <Badge variant={statusVariant(m.domains.status)}>{m.domains.status.replace("_", " ")}</Badge>}</td>
              <td className="px-3 py-2">{m.owner}</td>
              <td className="px-3 py-2">{fmt(m.created_at)}</td>
              <td className="px-3 py-2">
                <Button size="sm" variant="ghost" aria-label={`Remove ${m.address}`} disabled={busy === m.id} onClick={() => remove(m.id, "mailbox", m.address)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </td>
            </tr>
          ))}
        </TableWrap>
      </section>
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">Aliases</h2>
        <TableWrap head={["Alias", "Delivers to", "Owner", "Created", ""]} empty={!data.aliases.length}>
          {data.aliases.map((a: any) => (
            <tr key={a.id}>
              <td className="px-3 py-2 font-medium">{a.address}</td>
              <td className="px-3 py-2">{a.target}</td>
              <td className="px-3 py-2">{a.owner}</td>
              <td className="px-3 py-2">{fmt(a.created_at)}</td>
              <td className="px-3 py-2">
                <Button size="sm" variant="ghost" aria-label={`Remove ${a.address}`} disabled={busy === a.id} onClick={() => remove(a.id, "alias", a.address)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </td>
            </tr>
          ))}
        </TableWrap>
      </section>
    </div>
  );
}

function Emails() {
  const list = useServerFn(adminListEmails);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("all");
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "emails", search, folder],
    queryFn: () => list({ data: { q: search || undefined, folder } }),
  });
  return (
    <div className="space-y-3">
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); setSearch(q); }}>
        <Input placeholder="Search subject or sender" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-sm" aria-label="Search emails" />
        <select value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Folder"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          {["all", "inbox", "sent", "drafts", "archive", "spam", "trash"].map((f) => <option key={f} value={f}>{f === "all" ? "All folders" : f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
        </select>
        <Button type="submit" variant="outline">Search</Button>
      </form>
      <p className="text-xs text-muted-foreground">Shows the latest 200 matching emails. Message contents stay private to each user.</p>
      {isLoading ? <Loading /> : error || !data ? <ErrorBox error={error} /> : (
        <TableWrap head={["When", "Folder", "From", "To", "Subject", "Delivery", "Account"]} empty={!data.length}>
          {data.map((e: any) => (
            <tr key={e.id}>
              <td className="whitespace-nowrap px-3 py-2">{fmt(e.created_at)}</td>
              <td className="px-3 py-2 capitalize">{e.folder}</td>
              <td className="px-3 py-2">{e.from_address}</td>
              <td className="px-3 py-2">{(e.to_addresses ?? []).join(", ")}</td>
              <td className="max-w-[240px] truncate px-3 py-2">{e.subject || "(no subject)"}</td>
              <td className="px-3 py-2">{e.delivery_status ? <Badge variant={["bounced", "failed", "complained"].includes(e.delivery_status) ? "destructive" : "outline"}>{e.delivery_status}</Badge> : "—"}</td>
              <td className="px-3 py-2">{e.owner}</td>
            </tr>
          ))}
        </TableWrap>
      )}
    </div>
  );
}

function Resend() {
  const fn = useServerFn(adminResendStatus);
  const { data, isLoading, error, refetch, isFetching } = useQuery({ queryKey: ["admin", "resend"], queryFn: () => fn() });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox error={error} />;
  return (
    <div className="space-y-8">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">Domains in Resend</h2>
        <TableWrap head={["Domain", "Status", "Region", "Added"]} empty={!data.domains.length}>
          {data.domains.map((d) => (
            <tr key={d.id}>
              <td className="px-3 py-2 font-medium">{d.name}</td>
              <td className="px-3 py-2"><Badge variant={statusVariant(d.status)}>{d.status.replace("_", " ")}</Badge></td>
              <td className="px-3 py-2">{d.region ?? "—"}</td>
              <td className="px-3 py-2">{fmt(d.created_at)}</td>
            </tr>
          ))}
        </TableWrap>
      </section>
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">Incoming-mail webhooks</h2>
        <TableWrap head={["Endpoint", "Status", "Events"]} empty={!data.webhooks.length}>
          {data.webhooks.map((w) => (
            <tr key={w.id}>
              <td className="break-all px-3 py-2">{w.endpoint}</td>
              <td className="px-3 py-2"><Badge variant={w.status === "enabled" ? "default" : "outline"}>{w.status}</Badge></td>
              <td className="px-3 py-2 text-xs">{w.events.join(", ") || "—"}</td>
            </tr>
          ))}
        </TableWrap>
      </section>
    </div>
  );
}
