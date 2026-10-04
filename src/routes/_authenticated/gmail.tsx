import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Inbox as InboxIcon, Loader2, LogOut, Mail, RefreshCw, Reply, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell, useCompose } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { completeGmailConnect, disconnectGmail, getGmailMessage, listGmail, startGmailConnect, trashGmailMessages } from "@/lib/gmail.functions";

const LABELS = [
  { id: "INBOX", label: "Inbox" },
  { id: "STARRED", label: "Starred" },
  { id: "SENT", label: "Sent" },
  { id: "ALL", label: "All mail" },
] as const;
type Label = (typeof LABELS)[number]["id"];

export const Route = createFileRoute("/_authenticated/gmail")({
  validateSearch: z.object({ id: z.string().optional(), label: z.enum(["INBOX", "STARRED", "SENT", "ALL"]).optional() }),
  head: () => ({
    meta: [
      { title: "Gmail — 3ʙɪ Mail" },
      { name: "description", content: "Read your Gmail inbox inside 3ʙɪ Mail." },
      { property: "og:title", content: "Gmail — 3ʙɪ Mail" },
      { property: "og:description", content: "Read your Gmail inbox inside 3ʙɪ Mail." },
    ],
  }),
  component: () => (
    <AppShell>
      <GmailPage />
    </AppShell>
  ),
});

function fmtDate(s: string) {
  const d = new Date(s);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}
const nameOf = (from: string) => from.replace(/<.*>/, "").replace(/"/g, "").trim() || from;
const addrOf = (from: string) => /<([^>]+)>/.exec(from)?.[1] ?? from;

function waitForOAuth(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    const onMessage = (e: MessageEvent) => {
      const t = e.data?.type;
      if (e.origin !== window.location.origin || e.source !== popup || e.data?.connectorId !== "google_mail") return;
      if (t !== "appUserConnectorOAuthComplete" && t !== "appUserConnectorOAuthFailed") return;
      cleanup();
      if (t === "appUserConnectorOAuthComplete") resolve(typeof e.data?.code === "string" ? e.data.code : null);
      else reject(new Error("Gmail connection failed."));
    };
    const poll = window.setInterval(() => {
      if (popup.closed) {
        cleanup();
        reject(new Error("The Google window was closed before finishing."));
      }
    }, 500);
    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(poll);
    };
    window.addEventListener("message", onMessage);
  });
}

function GmailPage() {
  const { id, label = "INBOX" } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const list = useServerFn(listGmail);
  const start = useServerFn(startGmailConnect);
  const complete = useServerFn(completeGmailConnect);
  const disconnect = useServerFn(disconnectGmail);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [connecting, setConnecting] = useState(false);

  const query = useInfiniteQuery({
    queryKey: ["gmail", label, q],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => list({ data: { label, q, pageToken: pageParam } }),
    getNextPageParam: (last) => (last.state === "ok" ? last.nextPageToken ?? undefined : undefined),
    staleTime: 30_000,
  });
  const first = query.data?.pages[0];
  const messages = query.data?.pages.flatMap((p) => (p.state === "ok" ? p.messages : [])) ?? [];

  async function connect() {
    const popup = window.open("", "gmail-oauth", "width=600,height=720");
    if (!popup) return void toast.error("Your browser blocked the Google window. Allow pop-ups and try again.");
    setConnecting(true);
    try {
      const reconnect = first?.state === "reconnect";
      const { authorizationUrl } = await start();
      const done = waitForOAuth(popup);
      popup.location.href = authorizationUrl;
      const code = await done;
      if (code) await complete({ data: { code } });
      await qc.invalidateQueries({ queryKey: ["gmail"] });
      toast.success(reconnect ? "Reconnected to Gmail" : "Gmail connected");
    } catch (e: any) {
      popup.close();
      toast.error(e.message);
    } finally {
      setConnecting(false);
    }
  }

  async function doDisconnect() {
    try {
      await disconnect();
      qc.removeQueries({ queryKey: ["gmail"] });
      await qc.invalidateQueries({ queryKey: ["gmail"] });
      navigate({ to: "/gmail", search: {} });
      toast.success("Gmail disconnected");
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  if (query.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">Couldn't load Gmail right now.</p>
        <Button variant="secondary" onClick={() => query.refetch()}>Try again</Button>
      </div>
    );
  }
  if (!first || first.state !== "ok") {
    const reconnect = first?.state === "reconnect";
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Mail className="h-7 w-7" />
          </div>
          <h1 className="font-display text-xl font-semibold">{reconnect ? "Reconnect Gmail" : "See your Gmail here"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {reconnect
              ? "Your Gmail access needs to be renewed."
              : "Connect your Gmail to read it next to your own-domain mail. Emails you delete here also move to Trash in Gmail."}
          </p>
          <Button className="mt-5 h-11 w-full sm:w-auto" onClick={connect} disabled={connecting}>
            {connecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {reconnect ? "Reconnect Gmail" : "Connect Gmail"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <section aria-label="Gmail messages" className={`${id ? "hidden md:flex" : "flex"} w-full min-w-0 flex-col border-r border-border md:w-[340px] md:shrink-0 xl:w-[400px]`}>
        <div className="space-y-3 border-b border-border p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-semibold">Gmail</h1>
              <p className="truncate text-xs text-muted-foreground">{first.email}</p>
            </div>
            <Button variant="ghost" size="icon" className="h-11 w-11 md:h-9 md:w-9" aria-label="Refresh" onClick={() => query.refetch()}>
              <RefreshCw className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`} />
            </Button>
            <Button variant="ghost" size="icon" className="h-11 w-11 md:h-9 md:w-9" aria-label="Disconnect Gmail" title="Disconnect Gmail" onClick={doDisconnect}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setQ(qInput.trim());
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" aria-label="Search Gmail" className="h-11 pl-9 md:h-9" placeholder="Search Gmail" value={qInput} onChange={(e) => setQInput(e.target.value)} />
          </form>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Gmail folders">
            {LABELS.map((l) => (
              <Button
                key={l.id}
                role="tab"
                aria-selected={label === l.id}
                size="sm"
                variant={label === l.id ? "secondary" : "ghost"}
                className="h-9 shrink-0"
                onClick={() => navigate({ to: "/gmail", search: { label: l.id as Label } })}
              >
                {l.label}
              </Button>
            ))}
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto overscroll-contain pb-24 lg:pb-0">
          {query.isFetching && !query.isFetchingNextPage && messages.length === 0 ? (
            Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="space-y-2 border-b border-border px-4 py-4" aria-hidden>
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-full" />
              </li>
            ))
          ) : messages.length === 0 ? (
            <li className="p-10 text-center text-sm text-muted-foreground">
              <InboxIcon className="mx-auto mb-3 h-8 w-8 opacity-50" aria-hidden />
              {q ? "No messages match your search." : "Nothing here."}
            </li>
          ) : (
            messages.map((m) => (
              <li key={m.id} className={`border-b border-border hover:bg-accent ${m.id === id ? "bg-accent" : ""}`}>
                <button
                  type="button"
                  className="w-full px-4 py-3 text-left"
                  aria-current={m.id === id ? "true" : undefined}
                  onClick={() => navigate({ to: "/gmail", search: { label, id: m.id } })}
                >
                  <div className="flex items-baseline gap-2">
                    {m.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                    <span className={`truncate text-sm ${m.unread ? "font-semibold" : "text-muted-foreground"}`}>{nameOf(m.from)}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">{fmtDate(m.date)}</span>
                  </div>
                  <div className={`truncate text-sm ${m.unread ? "font-semibold" : ""}`}>{m.subject || "(no subject)"}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.snippet}</div>
                </button>
              </li>
            ))
          )}
          {query.hasNextPage && (
            <li className="p-3">
              <Button variant="ghost" className="h-11 w-full" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                {query.isFetchingNextPage && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Load more
              </Button>
            </li>
          )}
        </ul>
      </section>
      <section aria-label="Message" className={`${id ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {id ? (
          <GmailReader key={id} id={id} onBack={() => navigate({ to: "/gmail", search: { label } })} onReconnect={connect} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Select an email to read</div>
        )}
      </section>
    </>
  );
}

function GmailReader({ id, onBack, onReconnect }: { id: string; onBack: () => void; onReconnect: () => void }) {
  const get = useServerFn(getGmailMessage);
  const trash = useServerFn(trashGmailMessages);
  const qc = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  async function doDelete() {
    setDeleting(true);
    try {
      const r = await trash({ data: { ids: [id] } });
      if (r.state !== "ok") {
        toast.error("Allow 3ʙɪ Mail to manage your Gmail to delete emails.", { action: { label: "Reconnect", onClick: onReconnect } });
        return;
      }
      qc.setQueriesData({ queryKey: ["gmail"] }, (old: any) =>
        old?.pages ? { ...old, pages: old.pages.map((p: any) => (p.state === "ok" ? { ...p, messages: p.messages.filter((m: any) => m.id !== id) } : p)) } : old,
      );
      qc.invalidateQueries({ queryKey: ["gmail"] });
      toast.success("Moved to Trash in Gmail");
      onBack();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  }
  const compose = useCompose();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["gmail-msg", id], queryFn: () => get({ data: { id } }), staleTime: 5 * 60_000 });
  useEffect(() => {
    if (data && data.state !== "ok") toast.error("Gmail needs to be reconnected.");
  }, [data]);

  const msg = data && "subject" in data ? data : null;
  const plain = msg ? msg.text || (msg.html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-1 border-b border-border px-2 py-1 md:px-4 md:py-2" role="toolbar" aria-label="Message actions">
        <Button variant="ghost" size="icon" className="h-11 w-11 md:hidden" aria-label="Back to list" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        {msg && (
          <Button
            variant="ghost"
            size="sm"
            className="h-11 md:h-9"
            onClick={() =>
              compose({
                to: addrOf(msg.from),
                subject: msg.subject.startsWith("Re:") ? msg.subject : `Re: ${msg.subject}`,
                body: `\n\nOn ${new Date(msg.date).toLocaleString()}, ${msg.from} wrote:\n${plain
                  .split("\n")
                  .map((l) => `> ${l}`)
                  .join("\n")}`,
                inReplyTo: msg.messageId || undefined,
              })
            }
          >
            <Reply className="mr-1 h-4 w-4" /> Reply from my domain
          </Button>
        )}
        {msg && (
          <Button variant="ghost" size="sm" className="ml-auto h-11 md:h-9" onClick={doDelete} disabled={deleting} aria-label="Delete (move to Gmail Trash)">
            {deleting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1 h-4 w-4" />} Delete
          </Button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-24 sm:px-6 md:px-8 md:py-6 lg:pb-6">
        {isLoading ? (
          <div className="space-y-3" aria-hidden>
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : isError ? (
          <div className="text-center text-sm text-muted-foreground">
            Couldn't open this email. <Button variant="link" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : msg ? (
          <>
            <h2 className="break-words font-display text-xl font-semibold md:text-2xl">{msg.subject || "(no subject)"}</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground" aria-hidden>
                {nameOf(msg.from)[0]?.toUpperCase()}
              </div>
              <div className="min-w-0 break-words text-sm">
                <div className="font-semibold">{msg.from}</div>
                <div className="text-muted-foreground">
                  to {msg.to}
                  {msg.cc && `, cc ${msg.cc}`} · {new Date(msg.date).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="mt-6">
              {msg.html ? (
                // Sandboxed iframe: no scripts, isolated from the app.
                <iframe
                  title="Email body"
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                  srcDoc={`<base target="_blank"><style>body{margin:0;font-family:sans-serif;background:#fff;color:#111;padding:16px}</style>${msg.html}`}
                  loading="lazy"
                  className="h-[65dvh] w-full rounded-lg border border-border bg-card md:h-[70vh]"
                />
              ) : (
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{msg.text}</pre>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
