import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Row = { id: string; folder: string; from_name: string | null; from_address: string; subject: string; snippet: string | null; mailbox_id: string | null };

/** Live inbox: one realtime subscription for the whole app, plus in-app toast and system notification on new mail. */
export function useLiveMail() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const navRef = useRef(navigate);
  navRef.current = navigate;

  useEffect(() => {
    let ch: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id;
      if (!uid || cancelled) return;
      ch = supabase
        .channel(`emails-live-${uid}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "emails", filter: `owner_id=eq.${uid}` }, (payload) => {
          qc.invalidateQueries({ queryKey: ["emails"] });
          qc.invalidateQueries({ queryKey: ["unread"] });
          if (payload.eventType !== "INSERT") return;
          const r = payload.new as Row;
          if (r.folder !== "inbox") return;
          const who = r.from_name || r.from_address;
          const title = `New email from ${who}`;
          const body = r.subject || r.snippet || "(no subject)";
          const open = () => navRef.current({ to: "/mail/$folder", params: { folder: "inbox" }, search: { id: r.id } as never });
          toast(title, { description: body, action: { label: "Open", onClick: open } });
          if (document.hidden && "Notification" in window && Notification.permission === "granted" && localStorage.getItem("3bi-notify") !== "off") {
            try {
              const n = new Notification(title, { body, icon: "/icon-192.png", tag: r.id });
              n.onclick = () => { window.focus(); open(); n.close(); };
            } catch { /* some mobile browsers only allow notifications from a service worker */ }
          }
        })
        .subscribe();
    });
    return () => {
      cancelled = true;
      if (ch) supabase.removeChannel(ch);
    };
  }, [qc]);
}

/** Mirrors the unread count onto the tab title and installed-app icon. */
export function useUnreadBadge(count: number) {
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = count > 0 ? `(${count}) ${base}` : base;
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (count > 0) nav.setAppBadge?.(count).catch(() => {});
    else nav.clearAppBadge?.().catch(() => {});
  }, [count]);
}
