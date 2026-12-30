import { ConnectedOrbitLogo } from "@/components/ConnectedOrbitLogo";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, AtSign, CalendarDays, HardDrive, FileText, Globe, Inbox, LifeBuoy, LogOut, Mail, Menu, MessageSquare, MoreHorizontal, PenSquare, Phone, Send, Trash2, Video, Map as MapIcon } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ComposeDialog, type ComposeInit } from "./ComposeDialog";
import { InstallAppButton } from "./InstallAppButton";
import { SetPasswordButton } from "./SetPasswordButton";
import { NotifyButton } from "./NotifyButton";
import { useLiveMail, useUnreadBadge } from "./useLiveMail";
import { createContext, useContext } from "react";
import { Plug, ShieldAlert, ShieldBan, ShieldCheck, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { isAdmin } from "@/lib/admin.functions";
import { FolderTree } from "./MailFolders";
import { DensitySwitch, ThemeSwitch } from "./useTheme";
import { BRAND } from "@/lib/brand";

function AdminLink({ className }: { className: string }) {
  const check = useServerFn(isAdmin);
  const { data } = useQuery({ queryKey: ["admin", "me"], queryFn: () => check(), staleTime: 5 * 60_000 });
  if (!data?.admin) return null;
  return (
    <Link to="/admin" className={className} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
      <ShieldCheck className="h-4 w-4" aria-hidden /> Admin
    </Link>
  );
}

export const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "sent", label: "Sent", icon: Send },
  { id: "drafts", label: "Drafts", icon: FileText },
  { id: "archive", label: "Archive", icon: Archive },
  { id: "spam", label: "Spam", icon: ShieldAlert },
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
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("id,default_mailbox_id").eq("id", u.user.id).maybeSingle();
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
      const { data } = await supabase.from("emails").select("mailbox_id").eq("folder", "inbox").is("custom_folder_id", null).eq("read", false).limit(5000);
      return data ?? [];
    },
  });
  const { data: spamUnread = 0 } = useQuery({
    queryKey: ["unread", "spam"],
    queryFn: async () => {
      const { count } = await supabase.from("emails").select("id", { count: "exact", head: true }).eq("folder", "spam").eq("read", false);
      return count ?? 0;
    },
  });
  const unreadBy = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of unreadRows) if (r.mailbox_id) m.set(r.mailbox_id, (m.get(r.mailbox_id) ?? 0) + 1);
    return m;
  }, [unreadRows]);
  useLiveMail();
  useUnreadBadge(unreadRows.length);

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

  const [menuOpen, setMenuOpen] = useState(false);
  const [isGoogleUser, setIsGoogleUser] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const providers = (data.user?.app_metadata?.["providers"] as string[] | undefined) ?? [];
      setIsGoogleUser(providers.includes("google") || data.user?.app_metadata?.["provider"] === "google");
    });
  }, []);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => setMenuOpen(false), [pathname, activeMailbox]);
  const openCompose = (init?: ComposeInit) => {
    setMenuOpen(false);
    setCompose(init ?? {});
  };
  const navItem = "flex min-h-11 items-center gap-3 rounded-md border border-transparent px-3 text-sm text-sidebar-foreground transition-colors hover:border-primary/15 hover:bg-sidebar-accent lg:min-h-9";

  const groupLabel = "mb-2 px-3 text-xs font-semibold uppercase text-muted-foreground";
  const tab = "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground";
  const tabOn = { className: "!text-primary" };
  const sidebar = (
    <>
      <Link to="/mail/$folder" params={{ folder: "inbox" }} className="mb-6 flex items-center gap-2 px-2 font-display text-xl font-bold">
        <ConnectedOrbitLogo size={28} alt="" className="h-7 w-7" />
        <span className="text-primary">3ʙɪ</span>
      </Link>
      <Button className="mb-6 hidden justify-start gap-2 lg:flex" onClick={() => openCompose()}>
        <PenSquare className="h-4 w-4" /> Compose
      </Button>
      <nav aria-label="Folders" className="space-y-1">
        <div className={groupLabel}>Mail</div>
        {FOLDERS.map((f) => (
          <div key={f.id}>
          <Link
            key={f.id}
            to="/mail/$folder"
            params={{ folder: f.id }}
            search={activeMailbox ? { mailbox: activeMailbox } : {}}
            className={navItem}
            activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}
            activeOptions={{ includeSearch: false }}
          >
            <f.icon className="h-4 w-4" aria-hidden />
            <span className="flex-1">{f.label}</span>
            {f.id === "inbox" && unreadRows.length > 0 && (
              <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">
                {activeMailbox ? unreadBy.get(activeMailbox) ?? 0 : unreadRows.length}
              </span>
            )}
            {f.id === "spam" && spamUnread > 0 && (
              <span className="text-xs font-semibold text-muted-foreground" aria-label={`${spamUnread} unread spam`}>{spamUnread}</span>
            )}
          </Link>
          {f.id === "inbox" && pathname.startsWith("/mail/") && <div className="ml-3"><FolderTree parent="inbox" mailbox={activeMailbox} /></div>}
          </div>
        ))}
        {pathname.startsWith("/mail/") && <FolderTree mailbox={activeMailbox} />}
      </nav>

      {boxes.length > 0 && (
        <nav aria-label="Addresses" className="mt-6 border-t border-sidebar-border pt-4">
          <div className="mb-2 px-3 text-xs font-semibold uppercase text-muted-foreground">Addresses</div>
          <Link
            to="/mail/$folder"
            params={{ folder: "inbox" }}
            search={{}}
            className={`${navItem} ${!activeMailbox ? "!text-primary font-semibold" : ""}`}
          >
            <Inbox className="h-4 w-4" aria-hidden /> All inboxes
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
                    aria-current={activeMailbox === b.id ? "page" : undefined}
                    className={`${navItem} gap-2 ${activeMailbox === b.id ? "bg-sidebar-accent !text-primary font-semibold" : ""}`}
                  >
                    <AtSign className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{b.address.split("@")[0]}</span>
                    {n > 0 && <span className="text-xs font-semibold text-primary" aria-label={`${n} unread`}>{n}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      )}

      <nav aria-label="Apps" className="mt-6 space-y-1 border-t border-sidebar-border pt-4">
        <div className={groupLabel}>Apps</div>
        <Link to="/calendar" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <CalendarDays className="h-4 w-4" aria-hidden /> Calendar
        </Link>
        <Link to="/drive" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <HardDrive className="h-4 w-4" aria-hidden /> Drive
        </Link>
        <Link to="/meet" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <Video className="h-4 w-4" aria-hidden /> Meets
        </Link>
        <Link to="/maps" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <MapIcon className="h-4 w-4" aria-hidden /> Maps
        </Link>
        {isGoogleUser && (
          <Link to="/gmail" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
            <Mail className="h-4 w-4" aria-hidden /> Gmail
          </Link>
        )}
      </nav>
      <nav aria-label="Manage" className="mt-6 space-y-1 border-t border-sidebar-border pt-4">
        <div className={groupLabel}>Manage</div>
        <Link to="/domains" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <Globe className="h-4 w-4" aria-hidden /> Domains & addresses
        </Link>
        <Link to="/settings/senders" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <ShieldBan className="h-4 w-4" aria-hidden /> Spam & senders
        </Link>
        <Link to="/settings/integrations" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <Plug className="h-4 w-4" aria-hidden /> Integrations
        </Link>
        <Link to="/forms" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <Inbox className="h-4 w-4" aria-hidden /> Form messages
        </Link>
        <AdminLink className={navItem} />
      </nav>
      <nav aria-label="Help" className="mt-6 space-y-1 border-t border-sidebar-border pt-4">
        <div className={groupLabel}>Help</div>
        <Link to="/contact" className={navItem}><LifeBuoy className="h-4 w-4" aria-hidden /> Help & support</Link>
        <div role="group" aria-label="Contact support directly" className="grid grid-cols-3 gap-1 px-1 py-1">
          <a href={`mailto:${BRAND.supportEmail}`} onClick={() => setMenuOpen(false)} aria-label="Email support" title={BRAND.supportEmail} className="flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <Mail className="h-4 w-4 shrink-0" aria-hidden /> Email
          </a>
          <a href={BRAND.callHref} onClick={() => setMenuOpen(false)} aria-label="Call support" title={BRAND.phone} className="flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <Phone className="h-4 w-4 shrink-0" aria-hidden /> Call
          </a>
          <a href={BRAND.smsHref} onClick={() => setMenuOpen(false)} aria-label="Text support" title={BRAND.phone} className="flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <MessageSquare className="h-4 w-4 shrink-0" aria-hidden /> Text
          </a>
        </div>
        <Link to="/resources" className={navItem} activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}>
          <Sparkles className="h-4 w-4" aria-hidden /> AI resources
        </Link>
      </nav>
      <div role="group" aria-label="Account" className="mt-6 space-y-1 border-t border-sidebar-border pt-4 mb-4">
        <div className={groupLabel}>Account</div>
        <NotifyButton className={`${navItem} w-full`} />
        <SetPasswordButton className={`${navItem} w-full`} />
        <InstallAppButton className={`${navItem} w-full`} />
        <div className="px-3 pt-3"><p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Appearance</p><ThemeSwitch /><p className="mb-1.5 mt-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Density</p><DensitySwitch /></div>
      </div>
      <button
        className={`${navItem} mt-auto !text-muted-foreground hover:!text-foreground`}
        onClick={async () => {
          await qc.cancelQueries();
          qc.clear();
          await supabase.auth.signOut();
          navigate({ to: "/auth", replace: true });
        }}
      >
        <LogOut className="h-4 w-4" aria-hidden /> Sign out
      </button>
    </>
  );

  return (
    <ComposeCtx.Provider value={openCompose}>
      <div className="secure-electric flex h-dvh flex-col overflow-hidden bg-background lg:flex-row">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
          Skip to content
        </a>
        <header className="app-mobile-header flex shrink-0 items-center gap-2 border-b border-border bg-sidebar px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-11 w-11" aria-label={unreadRows.length ? `Open menu, ${unreadRows.length} unread` : "Open menu"}>
                <Menu className="h-5 w-5" />
                {unreadRows.length > 0 && (
                  <span className="absolute right-1 top-1 min-w-4 rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
                    {unreadRows.length > 99 ? "99+" : unreadRows.length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="secure-electric app-sidebar flex w-[85vw] max-w-xs flex-col overflow-y-auto bg-sidebar p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              {sidebar}
            </SheetContent>
          </Sheet>
          <Link to="/mail/$folder" params={{ folder: "inbox" }} className="flex min-w-0 items-center gap-2 font-display text-lg font-bold">
            <ConnectedOrbitLogo size={24} alt="" className="h-6 w-6 shrink-0" />
            <span className="truncate"><span className="text-primary">3ʙɪ</span></span>
          </Link>
        </header>
        <aside className="app-sidebar hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-4 lg:flex">{sidebar}</aside>
        <main id="main" className="app-main flex min-h-0 min-w-0 flex-1">{children}</main>
        <nav aria-label="Apps" data-testid="app-tabbar" className="grid shrink-0 grid-cols-5 border-t border-border bg-sidebar pb-[env(safe-area-inset-bottom)] lg:hidden">
          <Link to="/mail/$folder" params={{ folder: "inbox" }} className={`${tab} ${pathname.startsWith("/mail/") ? "!text-primary" : ""}`}><Mail className="h-5 w-5" aria-hidden />Mail</Link>
          <Link to="/calendar" className={tab} activeProps={tabOn}><CalendarDays className="h-5 w-5" aria-hidden />Calendar</Link>
          <Link to="/drive" className={tab} activeProps={tabOn}><HardDrive className="h-5 w-5" aria-hidden />Drive</Link>
          <Link to="/meet" className={tab} activeProps={tabOn}><Video className="h-5 w-5" aria-hidden />Meets</Link>
          <button type="button" className={tab} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}><MoreHorizontal className="h-5 w-5" aria-hidden />More</button>
        </nav>
      </div>
      {!compose && (
        <Button
          onClick={() => openCompose()}
          aria-label="Compose"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-5 z-40 h-14 w-14 rounded-full shadow-xl lg:hidden"
        >
          <PenSquare className="h-6 w-6" />
        </Button>
      )}
      {compose && <ComposeDialog init={compose} onClose={() => setCompose(null)} />}
    </ComposeCtx.Provider>
  );
}
