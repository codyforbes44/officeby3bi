import logoIcon from "@/assets/logo-icon.png";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, AtSign, FileText, Globe, Inbox, LogOut, PenSquare, Send, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ComposeDialog, type ComposeInit } from "./ComposeDialog";
import { createContext, useContext } from "react";

export const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "sent", label: "Sent", icon: Send },
  { id: "drafts", label: "Drafts", icon: FileText },
  { id: "archive", label: "Archive", icon: Archive },
  { id: "trash", label: "Trash", icon: Trash2 },
] as const;
export type FolderId = (typeof FOLDERS)[number]["id"];

const ComposeCtx = createContext<(init?: ComposeInit) => void>(() => {});
export const useCompose = () => useContext(ComposeCtx);

export type MailboxRow = { id: string; address: string; display_name: string | null; domain_id: string; domains: { name: string; status: string } | null };

export function useMailboxes() {
  return useQuery({
    queryKey: ["mailboxes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mailboxes")
        .select("id,address,display_name,domain_id,domains(name,status)")
        .order("address");
      if (error) throw error;
      return data as unknown as MailboxRow[];
    },
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("profiles").select("id,default_mailbox_id").eq("id", u.user!.id).maybeSingle();
      return data;
    },
  });
}

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [compose, setCompose] = useState<ComposeInit | null>(null);
  const search = useRouterState({ select: (s) => s.location.search as Record<string, unknown> });
  const activeMailbox = typeof search["mailbox"] === "string" ? (search["mailbox"] as string) : undefined;

  const { data: unreadRows = [] } = useQuery({
    queryKey: ["unread"],
    queryFn: async () => {
      const { data } = await supabase.from("emails").select("mailbox_id").eq("folder", "inbox").eq("read", false).limit(5000);
      return data ?? [];
    },
  });
  const unreadBy = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of unreadRows) if (r.mailbox_id) m.set(r.mailbox_id, (m.get(r.mailbox_id) ?? 0) + 1);
    return m;
  }, [unreadRows]);

  const { data: boxes = [] } = useMailboxes();
  const { data: domainCount } = useQuery({
    queryKey: ["domains", "count"],
    queryFn: async () => {
      const { count } = await supabase.from("domains").select("id", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  useEffect(() => {
    if (domainCount === 0 && !localStorage.getItem("3bi-welcome-skipped")) navigate({ to: "/welcome" });
  }, [domainCount, navigate]);

  const grouped = useMemo(() => {
    const g = new Map<string, MailboxRow[]>();
    for (const b of boxes) {
      const k = b.domains?.name ?? "—";
      g.set(k, [...(g.get(k) ?? []), b]);
    }
    return [...g.entries()];
  }, [boxes]);

  return (
    <ComposeCtx.Provider value={(init) => setCompose(init ?? {})}>
      <div className="flex h-screen overflow-hidden bg-background">
        <aside className="flex w-64 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-4">
          <Link to="/mail/$folder" params={{ folder: "inbox" }} className="mb-6 flex items-center gap-2 px-2 font-display text-xl font-bold">
            <img src={logoIcon} alt="" width={28} height={28} className="h-7 w-7" />
            <span><span className="text-primary">3ʙɪ</span> Mail</span>
          </Link>
          <Button className="mb-6 justify-start gap-2" onClick={() => setCompose({})}>
            <PenSquare className="h-4 w-4" /> Compose
          </Button>
          <nav className="space-y-1">
            {FOLDERS.map((f) => (
              <Link
                key={f.id}
                to="/mail/$folder"
                params={{ folder: f.id }}
                search={activeMailbox ? { mailbox: activeMailbox } : {}}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
                activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}
                activeOptions={{ includeSearch: false }}
              >
                <f.icon className="h-4 w-4" />
                <span className="flex-1">{f.label}</span>
                {f.id === "inbox" && unreadRows.length > 0 && (
                  <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">
                    {activeMailbox ? unreadBy.get(activeMailbox) ?? 0 : unreadRows.length}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {boxes.length > 0 && (
            <div className="mt-6 border-t border-sidebar-border pt-4">
              <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Addresses</div>
              <Link
                to="/mail/$folder"
                params={{ folder: "inbox" }}
                search={{}}
                className={`flex items-center gap-3 rounded-md px-3 py-1.5 text-sm hover:bg-sidebar-accent ${
                  !activeMailbox ? "text-primary font-semibold" : "text-sidebar-foreground"
                }`}
              >
                <Inbox className="h-4 w-4" /> All inboxes
              </Link>
              {grouped.map(([domain, list]) => (
                <div key={domain} className="mt-2">
                  <div className="truncate px-3 text-xs text-muted-foreground">{domain}</div>
                  {list.map((b) => {
                    const n = unreadBy.get(b.id) ?? 0;
                    return (
                      <Link
                        key={b.id}
                        to="/mail/$folder"
                        params={{ folder: "inbox" }}
                        search={{ mailbox: b.id }}
                        title={b.address}
                        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm hover:bg-sidebar-accent ${
                          activeMailbox === b.id ? "bg-sidebar-accent text-primary font-semibold" : "text-sidebar-foreground"
                        }`}
                      >
                        <AtSign className="h-3.5 w-3.5 shrink-0" />
                        <span className="flex-1 truncate">{b.address.split("@")[0]}</span>
                        {n > 0 && <span className="text-xs font-semibold text-primary">{n}</span>}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-sidebar-border pt-4">
            <Link
              to="/domains"
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}
            >
              <Globe className="h-4 w-4" /> Domains & addresses
            </Link>
          </div>
          <button
            className="mt-auto flex items-center gap-3 rounded-md px-3 py-2 pt-6 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            onClick={async () => {
              await qc.cancelQueries();
              qc.clear();
              await supabase.auth.signOut();
              navigate({ to: "/auth", replace: true });
            }}
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </aside>
        <main className="flex min-w-0 flex-1">{children}</main>
      </div>
      {compose && <ComposeDialog init={compose} onClose={() => setCompose(null)} />}
    </ComposeCtx.Provider>
  );
}
