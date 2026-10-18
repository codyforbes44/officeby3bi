import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, Inbox, Mail, MessageSquare, Plug, Reply, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

const KINDS = ["all", "contact", "integrations"] as const;
type Kind = (typeof KINDS)[number];

export const Route = createFileRoute("/_authenticated/forms")({
  staticData: { sitemap: false },
  validateSearch: z.object({ id: z.string().optional(), kind: z.enum(KINDS).optional() }),
  head: () => ({
    meta: [
      { title: "Form messages — 3ʙɪ" },
      { name: "description", content: "Every Contact and Integrations form message in one inbox." },
      { property: "og:title", content: "Form messages — 3ʙɪ" },
      { property: "og:description", content: "Every Contact and Integrations form message in one inbox." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AppShell>
      <FormsPage />
    </AppShell>
  ),
});

type Row = {
  id: string; subject: string; from_name: string | null; from_address: string;
  snippet: string | null; text_body: string | null; read: boolean; created_at: string;
};

const kindOf = (s: string): Exclude<Kind, "all"> => (s.startsWith("Contact message:") ? "contact" : "integrations");
const fmt = (s: string) => {
  const d = new Date(s);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
};

function FormsPage() {
  const { id, kind = "all" } = Route.useSearch();
  const nav = useNavigate({ from: "/forms" });
  const qc = useQueryClient();
  const [q, setQ] = useState("");

  const { data = [], isLoading, error } = useQuery({
    queryKey: ["form-messages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emails")
        .select("id, subject, from_name, from_address, snippet, text_body, read, created_at")
        .or("subject.like.Contact message:%,subject.like.Integration request:%")
        .neq("folder", "trash")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as Row[];
    },
  });

  const markRead = useMutation({
    mutationFn: async (mid: string) => {
      await supabase.from("emails").update({ read: true }).eq("id", mid);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["form-messages"] }),
  });

  const counts = useMemo(() => ({
    all: data.filter((r) => !r.read).length,
    contact: data.filter((r) => !r.read && kindOf(r.subject) === "contact").length,
    integrations: data.filter((r) => !r.read && kindOf(r.subject) === "integrations").length,
  }), [data]);

  const rows = data.filter((r) =>
    (kind === "all" || kindOf(r.subject) === kind) &&
    (!q || `${r.subject} ${r.from_name} ${r.from_address} ${r.text_body}`.toLowerCase().includes(q.toLowerCase())),
  );
  const open = data.find((r) => r.id === id);

  useEffect(() => {
    if (open && !open.read) markRead.mutate(open.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id]);

  const tabs: { k: Kind; label: string; icon: typeof Inbox }[] = [
    { k: "all", label: "All", icon: Inbox },
    { k: "contact", label: "Contact", icon: MessageSquare },
    { k: "integrations", label: "Integrations", icon: Plug },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border p-3 md:p-4">
        <h1 className="font-heading text-xl font-semibold">Form messages</h1>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages" className="pl-9" aria-label="Search messages" />
        </div>
        <div className="mt-3 flex gap-1 overflow-x-auto" role="tablist">
          {tabs.map(({ k, label, icon: I }) => (
            <button
              key={k} role="tab" aria-selected={kind === k}
              onClick={() => nav({ search: { kind: k === "all" ? undefined : k } })}
              className={`flex min-h-10 items-center gap-2 rounded-md border-b-2 px-3 text-sm ${kind === k ? "border-primary text-primary font-semibold" : "border-transparent text-muted-foreground hover:bg-accent"}`}
            >
              <I className="h-4 w-4" aria-hidden /> {label}
              {counts[k] > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{counts[k]}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <ul className={`min-h-0 overflow-y-auto border-r border-border md:w-[380px] md:shrink-0 ${open ? "hidden md:block" : "w-full"}`}>
          {isLoading && Array.from({ length: 6 }).map((_, i) => <li key={i} className="p-4"><Skeleton className="h-12 w-full" /></li>)}
          {error && <li className="p-4 text-sm text-destructive">Couldn't load messages.</li>}
          {!isLoading && !rows.length && (
            <li className="p-8 text-center text-sm text-muted-foreground">
              <Mail className="mx-auto mb-2 h-6 w-6" aria-hidden /> No form messages yet.
            </li>
          )}
          {rows.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => nav({ search: (s) => ({ ...s, id: r.id }) })}
                className={`flex w-full flex-col gap-0.5 border-b border-border px-4 py-3 text-left hover:bg-accent ${r.id === id ? "bg-accent" : ""}`}
              >
                <div className="flex items-center gap-2">
                  {!r.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                  <span className={`truncate ${r.read ? "" : "font-semibold"}`}>{r.from_name || r.from_address}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{fmt(r.created_at)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="shrink-0 rounded border border-border px-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {kindOf(r.subject) === "contact" ? "Contact" : "Integration"}
                  </span>
                  <span className={`truncate ${r.read ? "text-muted-foreground" : "font-medium"}`}>{r.subject.replace(/^[^:]+:\s*/, "")}</span>
                </div>
                <p className="truncate text-sm text-muted-foreground">{r.snippet}</p>
              </button>
            </li>
          ))}
        </ul>

        <section className={`min-h-0 flex-1 overflow-y-auto ${open ? "block" : "hidden md:block"}`}>
          {open ? (
            <article className="mx-auto max-w-3xl p-4 md:p-6">
              <Button variant="ghost" size="sm" className="mb-3 md:hidden" onClick={() => nav({ search: (s) => ({ ...s, id: undefined }) })}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <h2 className="font-heading text-xl font-semibold">{open.subject}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">{open.from_name}</span>
                <span className="text-muted-foreground">&lt;{open.from_address}&gt;</span>
                <span className="ml-auto text-muted-foreground">{new Date(open.created_at).toLocaleString()}</span>
              </div>
              <pre className="mt-6 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">{open.text_body}</pre>
              <div className="mt-6 flex gap-2">
                <Button asChild>
                  <a href={`mailto:${open.from_address}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}>
                    <Reply className="h-4 w-4" /> Reply
                  </a>
                </Button>
                <Button variant="outline" onClick={() => nav({ to: "/mail/$folder", params: { folder: "inbox" }, search: { id: open.id } as never })}>
                  <Building2 className="h-4 w-4" /> Open in Mail
                </Button>
              </div>
            </article>
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">Select a message to read it.</div>
          )}
        </section>
      </div>
    </div>
  );
}
