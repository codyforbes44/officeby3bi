import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Archive, FileText, Globe, Inbox, LogOut, PenSquare, Send, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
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

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [compose, setCompose] = useState<ComposeInit | null>(null);
  const { data: unread = 0 } = useQuery({
    queryKey: ["unread"],
    queryFn: async () => {
      const { count } = await supabase
        .from("emails")
        .select("id", { count: "exact", head: true })
        .eq("folder", "inbox")
        .eq("read", false);
      return count ?? 0;
    },
  });

  return (
    <ComposeCtx.Provider value={(init) => setCompose(init ?? {})}>
      <div className="flex h-screen overflow-hidden bg-background">
        <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4">
          <Link to="/mail/$folder" params={{ folder: "inbox" }} className="mb-6 px-2 font-display text-xl font-bold text-primary">
            3ʙɪ Mail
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
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
                activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }}
              >
                <f.icon className="h-4 w-4" />
                <span className="flex-1">{f.label}</span>
                {f.id === "inbox" && unread > 0 && (
                  <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">{unread}</span>
                )}
              </Link>
            ))}
          </nav>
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
            className="mt-auto flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            onClick={async () => {
              await supabase.auth.signOut();
              navigate({ to: "/auth" });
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
