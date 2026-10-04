import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Archive,
  Forward,
  Inbox as InboxIcon,
  Loader2,
  MailOpen,
  Mail,
  Reply,
  Search,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { aiAssist } from "@/lib/mail.functions";
import { AppShell, FOLDERS, useCompose, type FolderId } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/mail/$folder")({
  validateSearch: z.object({ id: z.string().optional(), mailbox: z.string().optional() }),
  beforeLoad: ({ params }) => {
    if (!FOLDERS.some((f) => f.id === params.folder)) throw notFound();
  },
  head: ({ params }) => ({
    meta: [
      { title: `${params.folder[0]?.toUpperCase()}${params.folder.slice(1)} — 3ʙɪ Mail` },
      { name: "description", content: "Your 3ʙɪ Mail mailbox." },
      { property: "og:title", content: "3ʙɪ Mail" },
      { property: "og:description", content: "Your 3ʙɪ Mail mailbox." },
    ],
  }),
  component: () => (
    <AppShell>
      <MailPage />
    </AppShell>
  ),
});

type EmailRow = {
  id: string;
  folder: FolderId;
  from_address: string;
  from_name: string | null;
  to_addresses: string[];
  cc_addresses: string[];
  subject: string;
  html: string | null;
  text_body: string | null;
  snippet: string | null;
  read: boolean;
  message_id: string | null;
  mailbox_id: string | null;
  delivery_status: string | null;
  created_at: string;
};

function fmtDate(s: string) {
  const d = new Date(s);
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function MailPage() {
  const { folder } = Route.useParams() as { folder: FolderId };
  const { id, mailbox } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const compose = useCompose();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => setSelected(new Set()), [folder, mailbox]);

  useEffect(() => {
    const ch = supabase
      .channel("emails-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "emails" }, () => {
        qc.invalidateQueries({ queryKey: ["emails"] });
        qc.invalidateQueries({ queryKey: ["unread"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const { data: emails = [], isLoading } = useQuery({
    queryKey: ["emails", folder, mailbox ?? "all"],
    queryFn: async () => {
      let qb = supabase.from("emails").select("*").eq("folder", folder);
      if (mailbox) qb = qb.eq("mailbox_id", mailbox);
      const { data, error } = await qb
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data as EmailRow[];
    },
  });

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return emails;
    return emails.filter((e) =>
      [e.subject, e.from_address, e.from_name, e.snippet, ...e.to_addresses].some((v) => v?.toLowerCase().includes(t)),
    );
  }, [emails, q]);

  const current = emails.find((e) => e.id === id) ?? null;

  async function update(ids: string[], patch: Partial<Pick<EmailRow, "folder" | "read">>) {
    const { error } = await supabase.from("emails").update(patch).in("id", ids);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["emails"] });
    qc.invalidateQueries({ queryKey: ["unread"] });
  }
  async function destroy(ids: string[]) {
    const { error } = await supabase.from("emails").delete().in("id", ids);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["emails"] });
  }
  async function move(ids: string[], to: FolderId) {
    await update(ids, { folder: to });
    if (current && ids.includes(current.id)) navigate({ to: "/mail/$folder", params: { folder }, search: mailbox ? { mailbox } : {} });
    setSelected(new Set());
  }

  function open(e: EmailRow) {
    if (e.folder === "drafts") {
      compose({
        to: e.to_addresses.join(", "),
        cc: e.cc_addresses.join(", "),
        subject: e.subject,
        body: e.text_body ?? "",
        draftId: e.id,
        mailboxId: e.mailbox_id,
      });
      return;
    }
    if (!e.read) update([e.id], { read: true });
    navigate({ to: "/mail/$folder", params: { folder }, search: { id: e.id, ...(mailbox ? { mailbox } : {}) } });
  }

  const sel = [...selected];
  const label = FOLDERS.find((f) => f.id === folder)!.label;

  return (
    <>
      <section className="flex w-[400px] shrink-0 flex-col border-r border-border">
        <div className="border-b border-border p-4">
          <h1 className="mb-3 font-display text-xl font-semibold">{label}</h1>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search mail" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {sel.length > 0 && (
          <div className="flex items-center gap-1 border-b border-border bg-muted px-3 py-2 text-sm">
            <span className="mr-auto">{sel.length} selected</span>
            <Button size="icon" variant="ghost" title="Mark read" onClick={() => update(sel, { read: true })}>
              <MailOpen className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" title="Mark unread" onClick={() => update(sel, { read: false })}>
              <Mail className="h-4 w-4" />
            </Button>
            {folder !== "archive" && (
              <Button size="icon" variant="ghost" title="Archive" onClick={() => move(sel, "archive")}>
                <Archive className="h-4 w-4" />
              </Button>
            )}
            {folder === "trash" ? (
              <Button
                size="icon"
                variant="ghost"
                title="Delete forever"
                onClick={() => {
                  destroy(sel);
                  setSelected(new Set());
                }}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            ) : (
              <Button size="icon" variant="ghost" title="Trash" onClick={() => move(sel, "trash")}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              <InboxIcon className="mx-auto mb-3 h-8 w-8 opacity-50" />
              Nothing in {label.toLowerCase()}.
            </div>
          ) : (
            filtered.map((e) => (
              <div
                key={e.id}
                onClick={() => open(e)}
                className={`flex cursor-pointer gap-3 border-b border-border px-4 py-3 hover:bg-accent ${
                  e.id === id ? "bg-accent" : ""
                }`}
              >
                <div onClick={(ev) => ev.stopPropagation()} className="pt-1">
                  <Checkbox
                    checked={selected.has(e.id)}
                    onCheckedChange={(c) => {
                      const n = new Set(selected);
                      c ? n.add(e.id) : n.delete(e.id);
                      setSelected(n);
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    {!e.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    <span className={`truncate text-sm ${e.read ? "text-muted-foreground" : "font-semibold"}`}>
                      {folder === "sent" || folder === "drafts"
                        ? `To: ${e.to_addresses.join(", ") || "—"}`
                        : e.from_name || e.from_address}
                    </span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">{fmtDate(e.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`truncate text-sm ${e.read ? "" : "font-semibold"}`}>{e.subject}</div>
                    {e.folder === "sent" && e.delivery_status && (
                      <span
                        className={`ml-auto shrink-0 rounded px-1.5 text-[10px] font-semibold uppercase ${
                          e.delivery_status === "delivered" ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"
                        }`}
                      >
                        {e.delivery_status}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{e.snippet}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
      <section className="min-w-0 flex-1">
        {current ? (
          <EmailDetail key={current.id} email={current} onMove={(f) => move([current.id], f)} onDelete={() => destroy([current.id])} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Select an email to read</div>
        )}
      </section>
    </>
  );
}

function EmailDetail({
  email,
  onMove,
  onDelete,
}: {
  email: EmailRow;
  onMove: (f: FolderId) => void;
  onDelete: () => void;
}) {
  const compose = useCompose();
  const ai = useServerFn(aiAssist);
  const [insights, setInsights] = useState<{ details: string; reply: string } | null>(null);
  const [busy, setBusy] = useState<"sum" | "reply" | null>(null);
  const plain = email.text_body || (email.html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const quoted = `\n\nOn ${new Date(email.created_at).toLocaleString()}, ${email.from_address} wrote:\n${plain
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n")}`;
  const reSubject = email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`;

  function useReply(text: string) {
    compose({
      to: email.from_address,
      subject: reSubject,
      body: text + quoted,
      inReplyTo: email.message_id ?? undefined,
      mailboxId: email.mailbox_id,
      matchAddresses: [...email.to_addresses, ...email.cc_addresses],
    });
  }

  async function run(mode: "insights" | "reply") {
    if (!plain) return void toast.error("This email has no text to analyze.");
    setBusy(mode === "insights" ? "sum" : "reply");
    try {
      const header = `From: ${email.from_name ? `${email.from_name} <${email.from_address}>` : email.from_address}\nSubject: ${email.subject}\nDate: ${new Date(email.created_at).toLocaleString()}\n\n`;
      const { text } = await ai({ data: { mode, input: header + plain.slice(0, 30000) } });
      if (mode === "insights") {
        const [d = "", r = ""] = text.split("===REPLY===");
        setInsights({ details: d.replace(/^\s*\**KEY DETAILS\**:?\s*/i, "").trim(), reply: r.trim() });
      } else
        compose({
          to: email.from_address,
          subject: reSubject,
          body: text + quoted,
          inReplyTo: email.message_id ?? undefined,
          mailboxId: email.mailbox_id,
          matchAddresses: [...email.to_addresses, ...email.cc_addresses],
        });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b border-border px-6 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            compose({ to: email.from_address, subject: reSubject, body: quoted, inReplyTo: email.message_id ?? undefined, mailboxId: email.mailbox_id, matchAddresses: [...email.to_addresses, ...email.cc_addresses] })
          }
        >
          <Reply className="mr-1 h-4 w-4" /> Reply
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            compose({
              subject: email.subject.startsWith("Fwd:") ? email.subject : `Fwd: ${email.subject}`,
              body: `\n\n---------- Forwarded message ----------\nFrom: ${email.from_address}\nSubject: ${email.subject}\n\n${plain}`,
              mailboxId: email.mailbox_id,
            })
          }
        >
          <Forward className="mr-1 h-4 w-4" /> Forward
        </Button>
        <Button variant="ghost" size="sm" onClick={() => run("insights")} disabled={busy !== null}>
          {busy === "sum" ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />} Summarize & suggest reply
        </Button>
        <Button variant="ghost" size="sm" onClick={() => run("reply")} disabled={busy !== null}>
          {busy === "reply" ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />} Smart reply
        </Button>
        <div className="ml-auto flex gap-1">
          {email.folder === "trash" || email.folder === "archive" ? (
            <Button variant="ghost" size="icon" title="Move to inbox" onClick={() => onMove("inbox")}>
              <Undo2 className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" title="Archive" onClick={() => onMove("archive")}>
              <Archive className="h-4 w-4" />
            </Button>
          )}
          {email.folder === "trash" ? (
            <Button variant="ghost" size="icon" title="Delete forever" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" title="Trash" onClick={() => onMove("trash")}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <h2 className="font-display text-2xl font-semibold">{email.subject}</h2>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground">
            {(email.from_name || email.from_address)[0]?.toUpperCase()}
          </div>
          <div className="text-sm">
            <div className="font-semibold">
              {email.from_name || email.from_address}{" "}
              {email.from_name && <span className="font-normal text-muted-foreground">&lt;{email.from_address}&gt;</span>}
            </div>
            <div className="text-muted-foreground">
              to {email.to_addresses.join(", ")}
              {email.cc_addresses.length > 0 && `, cc ${email.cc_addresses.join(", ")}`} ·{" "}
              {new Date(email.created_at).toLocaleString()}
            </div>
          </div>
        </div>
        {insights && (
          <div className="mt-5 space-y-3 rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm">
            <div>
              <div className="mb-1 flex items-center gap-1 font-semibold text-primary">
                <Sparkles className="h-4 w-4" /> Key details
              </div>
              <div className="whitespace-pre-wrap">{insights.details}</div>
            </div>
            {insights.reply && (
              <div className="border-t border-primary/30 pt-3">
                <div className="mb-1 font-semibold text-primary">Suggested reply</div>
                <div className="whitespace-pre-wrap rounded-md bg-background/60 p-3">{insights.reply}</div>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => useReply(insights.reply)}>
                    <Reply className="mr-1 h-4 w-4" /> Use this reply
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setInsights(null)}>
                    Dismiss
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="mt-6">
          {email.html ? (
            // Sandboxed iframe: no scripts, isolated from the app.
            <iframe
              title="Email body"
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              srcDoc={`<base target="_blank"><style>body{margin:0;font-family:sans-serif;background:#fff;color:#111;padding:16px}</style>${email.html}`}
              className="h-[70vh] w-full rounded-lg border border-border bg-card"
            />
          ) : (
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{email.text_body}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
