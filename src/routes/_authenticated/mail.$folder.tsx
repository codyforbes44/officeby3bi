import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useWebMCP } from "use-webmcp-tool";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Archive,
  ArrowLeft,
  AtSign,
  History,
  Send,
  Forward,
  Inbox as InboxIcon,
  Loader2,
  MailOpen,
  Mail,
  MoreVertical,
  Reply,
  Search,
  Paperclip,
  Download,
  Sparkles,
  Trash2,
  Undo2,
  ShieldAlert,
  ShieldCheck,
  BellOff,
  Tags,
  HardDrive,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { uploadFile } from "@/lib/drive-client";
import {
  aiAssist,
  applyMailOrganization,
  emptySpam,
  notSpam,
  planMailOrganization,
  reportSpam,
  unsubscribe,
  type OrganizationSuggestion,
} from "@/lib/mail.functions";
import { AppShell, FOLDERS, useCompose, type FolderId } from "@/components/mail/AppShell";
import { fmtSize } from "@/components/mail/ComposeDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MoveToFolder, useMailFolders } from "@/components/mail/MailFolders";
import { useTheme } from "@/components/mail/useTheme";
import { READER_TEXT } from "@/lib/theme";
import { folderPatch, folderPath, mailFolderDestination, systemFolderIds } from "@/lib/mail-folders";
import { emailBodyOptions, MAIL_LIST_COLUMNS } from "@/lib/mail-data";

export const Route = createFileRoute("/_authenticated/mail/$folder")({
  staticData: { sitemap: false },
  validateSearch: z.object({ id: z.string().optional(), mailbox: z.string().optional() }),
  beforeLoad: ({ params }) => {
    if (!mailFolderDestination.safeParse(params.folder).success) throw notFound();
  },
  head: ({ params }) => {
    const title = `${FOLDERS.find((folder) => folder.id === params.folder)?.label ?? "Mailbox"} — 3ʙɪ Mail`;
    const descriptions: Record<string, string> = {
      inbox: "Read incoming business email and follow up from your own domain in 3ʙɪ Mail.",
      sent: "Review email you have sent from your business addresses in 3ʙɪ Mail.",
      drafts: "Continue unfinished messages and prepare replies in 3ʙɪ Mail.",
      archive: "Find conversations you have archived in 3ʙɪ Mail.",
      spam: "Review unwanted messages and manage trusted senders in 3ʙɪ Mail.",
      trash: "Review deleted messages before restoring or permanently removing them in 3ʙɪ Mail.",
    };
    const description = descriptions[params.folder] ?? "Manage your business email in 3ʙɪ Mail.";
    return { meta: [
      { name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" },
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
    ] };
  },
  component: () => (
    <AppShell>
      <MailPage />
    </AppShell>
  ),
});

type EmailRow = {
  id: string;
  folder: FolderId;
  custom_folder_id: string | null;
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
  alias_id: string | null;
  created_at: string;
  spam_reason: string | null;
  list_unsubscribe: string | null;
  list_unsubscribe_post: boolean;
  list_id: string | null;
  unsubscribed_at: string | null;
};
type EmailListRow = Omit<EmailRow, "html" | "text_body">;

function fmtDate(s: string) {
  const d = new Date(s);
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function MailPage() {
  const { folder } = Route.useParams();
  const { data: customFolders = [] } = useMailFolders();
  const custom = !systemFolderIds.some((id) => id === folder);
  const { id, mailbox } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const compose = useCompose();
  const aliasMap = useAliasMap();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [category, setCategory] = useState<string | null>(null);

  useEffect(() => setSelected(new Set()), [folder, mailbox]);


  const PAGE = 100;
  const { data: pages, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["emails", "pages", folder, mailbox ?? "all"],
    initialPageParam: 0,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) => {
      let qb = supabase.from("emails").select(MAIL_LIST_COLUMNS);
      qb = custom ? qb.eq("custom_folder_id", folder) : qb.eq("folder", folder as FolderId).is("custom_folder_id", null);
      if (mailbox) qb = qb.eq("mailbox_id", mailbox);
      const { data, error } = await qb
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam, pageParam + PAGE - 1);
      if (error) throw error;
      return data as EmailListRow[];
    },
    getNextPageParam: (last, all) => (!Array.isArray(last) || last.length < PAGE ? undefined : (all?.length ?? 0) * PAGE),
  });
  const emails = useMemo(() => {
    const seen = new Set<string>();
    return (Array.isArray(pages?.pages) ? pages.pages : []).flat().filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));
  }, [pages]);
  const sentinel = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, emails.length]);

  const { data: categoryData } = useQuery({
    queryKey: ["mail-categories"],
    queryFn: async () => {
      const [{ data: categories, error: categoriesError }, { data: assignments, error: assignmentsError }] = await Promise.all([
        supabase.from("mail_categories").select("id,name").order("name"),
        supabase.from("email_category_assignments").select("email_id,category_id"),
      ]);
      if (categoriesError) throw categoriesError;
      if (assignmentsError) throw assignmentsError;
      return { categories: categories ?? [], assignments: assignments ?? [] };
    },
  });
  const categoryEmailIds = useMemo(() => {
    if (!category) return null;
    const categoryId = categoryData?.categories.find((item) => item.name === category)?.id;
    return new Set((categoryData?.assignments ?? []).filter((item) => item.category_id === categoryId).map((item) => item.email_id));
  }, [category, categoryData]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    const categoryFiltered = categoryEmailIds ? emails.filter((e) => categoryEmailIds.has(e.id)) : emails;
    if (!t) return categoryFiltered;
    return categoryFiltered.filter((e) =>
      [e.subject, e.from_address, e.from_name, e.snippet, ...e.to_addresses].some((v) => v?.toLowerCase().includes(t)),
    );
  }, [emails, q, categoryEmailIds]);

  const current = emails.find((e) => e.id === id) ?? null;

  async function update(ids: string[], patch: Partial<Pick<EmailRow, "folder" | "read" | "custom_folder_id">>) {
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
  async function move(ids: string[], to: string) {
    await update(ids, folderPatch(to));
    if (current && ids.includes(current.id)) navigate({ to: "/mail/$folder", params: { folder }, search: mailbox ? { mailbox } : {} });
    setSelected(new Set());
  }

  async function open(e: EmailListRow) {
    if (e.folder === "drafts") {
      let body;
      let attachments;
      try {
        [body, attachments] = await Promise.all([qc.fetchQuery(emailBodyOptions(e.id)), loadAttachments(e.id)]);
      } catch {
        toast.error("Couldn't open that draft. Please try again.");
        return;
      }
      compose({
        to: e.to_addresses.join(", "),
        cc: e.cc_addresses.join(", "),
        subject: e.subject,
        body: body.text_body ?? "",
        draftId: e.id,
        mailboxId: e.mailbox_id,
        attachments: attachments.map((a) => ({ path: a.storage_path, filename: a.filename, contentType: a.content_type, size: a.size })),
      });
      return;
    }
    if (!e.read) update([e.id], { read: true });
    navigate({ to: "/mail/$folder", params: { folder }, search: { id: e.id, ...(mailbox ? { mailbox } : {}) } });
  }

  const reportFn = useServerFn(reportSpam);
  const notSpamFn = useServerFn(notSpam);
  const emptyFn = useServerFn(emptySpam);
  async function spamAction(ids: string[], spam: boolean) {
    try {
      if (spam) await reportFn({ data: { ids, block: true } });
      else await notSpamFn({ data: { ids } });
      toast.success(spam ? "Reported as spam. Sender blocked." : "Moved to Inbox. Sender trusted.");
      qc.invalidateQueries({ queryKey: ["emails"] });
      qc.invalidateQueries({ queryKey: ["unread"] });
      qc.invalidateQueries({ queryKey: ["sender_rules"] });
      if (current && ids.includes(current.id)) closeEmail();
      setSelected(new Set());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    }
  }
  async function empty() {
    if (!confirm("Delete all spam forever?")) return;
    try {
      const { count } = await emptyFn();
      toast.success(`Deleted ${count} spam email${count === 1 ? "" : "s"}`);
      qc.invalidateQueries({ queryKey: ["emails"] });
      qc.invalidateQueries({ queryKey: ["unread"] });
      closeEmail();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  const sel = [...selected];
  const label = custom ? folderPath(folder, customFolders) : FOLDERS.find((f) => f.id === folder)?.label ?? "Mail";

  const closeEmail = () => navigate({ to: "/mail/$folder", params: { folder }, search: mailbox ? { mailbox } : {} });

  // Browser-agent tools for this screen; they act only on what the list shows.
  useWebMCP({
    name: "list_visible_emails",
    description: "List the emails currently shown in the open Mail folder, respecting the search box and category filter.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool("list_visible_emails", () => {
        if (isLoading) return "Mail is still loading; try again shortly.";
        if (filtered.length === 0) return "No emails shown.";
        return filtered
          .slice(0, 50)
          .map((e) => `${e.id}: ${e.read ? "" : "[unread] "}${e.from_name || e.from_address} — ${e.subject || "(no subject)"}`)
          .join("\n");
      }),
  });
  useWebMCP({
    name: "search_visible_emails",
    description: "Type a search term into the Mail search box to narrow the emails shown in the open folder. Pass an empty string to clear it.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Text to match against subject, sender, recipients and preview." } },
      required: ["query"],
      additionalProperties: false,
    },
    execute: ({ query }: { query: string }) =>
      runWebMCPTool("search_visible_emails", () => {
        if (typeof query !== "string") throw new Error("query must be text.");
        setQ(query);
        return query ? "Search applied." : "Search cleared.";
      }),
  });
  useWebMCP({
    name: "open_email",
    description: "Open one of the emails currently shown in the list, by ID from list_visible_emails. Opening an unread email marks it read.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Email ID from list_visible_emails." } },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: { untrustedContentHint: true },
    execute: ({ id: emailId }: { id: string }) =>
      runWebMCPTool("open_email", async () => {
        const target = typeof emailId === "string" ? filtered.find((e) => e.id === emailId) : undefined;
        if (!target) throw new Error("That email is not in the current view.");
        await open(target);
        return `Opened "${target.subject || "(no subject)"}".`;
      }),
  });

  return (
    <>
      <section
        aria-label={`${label} messages`}
        className={`app-panel ${current ? "hidden md:flex" : "flex"} min-h-0 w-full min-w-0 flex-col border-r border-border md:w-[340px] md:shrink-0 xl:w-[400px]`}
      >
        <div className="app-toolbar border-b border-border p-3 sm:p-4">
          <div className="mb-3 flex items-center gap-2">
            <h1 className="mr-auto min-w-0 break-words font-display text-xl font-semibold">{label}</h1>
            <Button size="sm" variant="outline" className="h-11 gap-1.5 px-2 md:h-9" onClick={() => setOrganizerOpen(true)} disabled={!emails.length}>
              <Sparkles className="h-4 w-4" /> <span className="hidden xl:inline">Organize with Muse</span><span className="xl:hidden">Organize</span>
            </Button>
            {folder === "spam" && emails.length > 0 && (
              <Button size="sm" variant="outline" className="h-11 md:h-9" onClick={empty}>
                <Trash2 className="mr-1 h-4 w-4" /> Empty spam
              </Button>
            )}
          </div>
          {folder === "spam" && (
            <p className="mb-3 text-xs text-muted-foreground">Spam is deleted automatically after 30 days.</p>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" aria-label="Search mail" className="h-11 pl-9 md:h-9" placeholder="Search mail" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {(categoryData?.categories.length ?? 0) > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Filter by category">
              <Button size="sm" variant={category === null ? "secondary" : "ghost"} className={`h-8 shrink-0 border ${category === null ? "mail-filter-active" : "mail-filter"}`} onClick={() => setCategory(null)}>All</Button>
              {categoryData?.categories.map((item) => (
                <Button key={item.id} size="sm" variant={category === item.name ? "secondary" : "ghost"} className={`h-8 shrink-0 gap-1 border ${category === item.name ? "mail-filter-active" : "mail-filter"}`} onClick={() => setCategory(item.name)}>
                  <Tags className="h-3.5 w-3.5" /> {item.name}
                </Button>
              ))}
            </div>
          )}
        </div>
        {sel.length > 0 && (
          <div className="app-toolbar flex items-center gap-1 border-b border-border bg-muted px-3 py-1 text-sm" role="toolbar" aria-label="Selected messages">
            <span className="mr-auto">{sel.length} selected</span>
            <MoveToFolder onMove={(destination) => void move(sel, destination)} />
            <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Organize selected with Muse" title="Organize with Muse" onClick={() => setOrganizerOpen(true)}>
              <Sparkles className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Mark read" title="Mark read" onClick={() => update(sel, { read: true })}>
              <MailOpen className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Mark unread" title="Mark unread" onClick={() => update(sel, { read: false })}>
              <Mail className="h-4 w-4" />
            </Button>
            {folder === "spam" ? (
              <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Not spam" title="Not spam" onClick={() => spamAction(sel, false)}>
                <ShieldCheck className="h-4 w-4" />
              </Button>
            ) : folder === "inbox" || folder === "archive" ? (
              <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Report spam" title="Report spam" onClick={() => spamAction(sel, true)}>
                <ShieldAlert className="h-4 w-4" />
              </Button>
            ) : null}
            {folder !== "archive" && (
              <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Archive" title="Archive" onClick={() => move(sel, "archive")}>
                <Archive className="h-4 w-4" />
              </Button>
            )}
            {folder === "trash" ? (
              <Button
                size="icon"
                variant="ghost"
                className="h-11 w-11 md:h-9 md:w-9"
                aria-label="Delete forever"
                title="Delete forever"
                onClick={() => {
                  destroy(sel);
                  setSelected(new Set());
                }}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            ) : (
              <Button size="icon" variant="ghost" className="h-11 w-11 md:h-9 md:w-9" aria-label="Move to trash" title="Trash" onClick={() => move(sel, "trash")}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
        <ul className="flex-1 overflow-y-auto overscroll-contain pb-24 lg:pb-0">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="space-y-2 border-b border-border px-4 py-4" aria-hidden>
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-full" />
              </li>
            ))
          ) : filtered.length === 0 ? (
            <li className="p-10 text-center text-sm text-muted-foreground">
              <InboxIcon className="mx-auto mb-3 h-8 w-8 opacity-50" aria-hidden />
              {q ? "No messages match your search." : `No mail in ${label}.`}
            </li>
          ) : (
            filtered.map((e) => (
              <li
                key={e.id}
                className={`mail-row flex gap-3 border-b border-border px-3 py-3 transition-colors hover:bg-accent sm:px-4 ${e.id === id ? "bg-primary/10 shadow-[inset_3px_0_0_var(--primary)]" : ""}`}
              >
                <div className="-m-2 flex items-start p-2 pt-3">
                  <Checkbox
                    aria-label={`Select ${e.subject || "message"}`}
                    className="h-5 w-5"
                    checked={selected.has(e.id)}
                    onCheckedChange={(c) => {
                      const n = new Set(selected);
                      c ? n.add(e.id) : n.delete(e.id);
                      setSelected(n);
                    }}
                  />
                </div>
                <button type="button" onClick={() => open(e)} className="min-w-0 flex-1 text-left focus-visible:outline-none" aria-current={e.id === id ? "true" : undefined}>
                  <div className="flex items-baseline gap-2">
                    {!e.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                    <span className={`truncate text-sm ${e.read ? "text-muted-foreground" : "font-semibold"}`}>
                      {folder === "sent" || folder === "drafts"
                        ? `To: ${e.to_addresses.join(", ") || "—"}`
                        : e.from_name || e.from_address}
                    </span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">{fmtDate(e.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`truncate text-sm ${e.read ? "" : "font-semibold"}`}>{e.subject || "(no subject)"}</div>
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
                  <div className="truncate text-xs text-muted-foreground">
                    {e.alias_id && aliasMap.get(e.alias_id) && (
                      <span className="mail-alias mr-1 rounded px-1 font-medium">via {aliasMap.get(e.alias_id)}</span>
                    )}
                    {e.snippet}
                  </div>
                </button>
              </li>
            ))
          )}
          {!isLoading && emails.length > 0 && (
            <li ref={sentinel} className="p-4 text-center text-xs text-muted-foreground">
              {hasNextPage ? (
                <Button size="sm" variant="ghost" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                  {isFetchingNextPage ? "Loading…" : "Load more"}
                </Button>
              ) : (
                "All messages loaded"
              )}
            </li>
          )}
        </ul>
      </section>
      <section aria-label="Message" className={`app-workspace ${current ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-1 flex-col`}>
        {current ? (
          <MessageReader key={current.id} email={current} onBack={closeEmail} onMove={(f) => move([current.id], f)} onDelete={() => destroy([current.id])} onSpam={(spam) => spamAction([current.id], spam)} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Select an email to read</div>
        )}
      </section>
      <MuseOrganizer
        open={organizerOpen}
        onOpenChange={setOrganizerOpen}
        folder={folder}
        mailboxId={mailbox}
        ids={sel.length ? sel : undefined}
        count={sel.length || emails.length}
        onApplied={() => {
          setSelected(new Set());
          setCategory(null);
          qc.invalidateQueries({ queryKey: ["emails"] });
          qc.invalidateQueries({ queryKey: ["unread"] });
          qc.invalidateQueries({ queryKey: ["mail-categories"] });
          closeEmail();
        }}
      />
    </>
  );
}

function MuseOrganizer({
  open,
  onOpenChange,
  folder,
  mailboxId,
  ids,
  count,
  onApplied,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder: string;
  mailboxId: string | undefined;
  ids: string[] | undefined;
  count: number;
  onApplied: () => void;
}) {
  const plan = useServerFn(planMailOrganization);
  const { data: folders = [] } = useMailFolders();
  const apply = useServerFn(applyMailOrganization);
  const [mode, setMode] = useState<"cleanup" | "categorize" | "both">("both");
  const [instructions, setInstructions] = useState("");
  const [suggestions, setSuggestions] = useState<OrganizationSuggestion[] | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const canMove = folder !== "sent" && folder !== "drafts";

  useEffect(() => {
    if (!open) {
      setSuggestions(null);
      setChecked(new Set());
    }
  }, [open]);

  const [total, setTotal] = useState(count);
  const [progress, setProgress] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    if (ids) return void setTotal(ids.length);
    let qb = supabase.from("emails").select("id", { count: "exact", head: true });
    qb = systemFolderIds.some((id) => id === folder) ? qb.eq("folder", folder as FolderId).is("custom_folder_id", null) : qb.eq("custom_folder_id", folder);
    if (mailboxId) qb = qb.eq("mailbox_id", mailboxId);
    qb.then(({ count: c }) => setTotal(c ?? count));
  }, [open, folder, mailboxId, ids, count]);

  async function createPlan(provider: "muse" | "lovable" = "muse") {
    setBusy(true);
    const base = { folder, mailboxId, mode: canMove ? mode : "categorize", instructions, provider } as const;
    const all: OrganizationSuggestion[] = [];
    try {
      let scanned = 0;
      if (ids) {
        for (let i = 0; i < ids.length; i += 100) {
          setProgress(`Analyzing ${i} of ${ids.length}…`);
          const r = await plan({ data: { ...base, ids: ids.slice(i, i + 100) } });
          all.push(...r.suggestions);
        }
      } else {
        for (;;) {
          setProgress(`Analyzing ${scanned} of ${total}…`);
          const r = await plan({ data: { ...base, offset: scanned, limit: 100 } });
          all.push(...r.suggestions);
          scanned += r.scanned;
          if (r.scanned < 100) break;
        }
      }
      setSuggestions(all);
      setChecked(new Set(all.map((item) => item.emailId)));
    } catch (error) {
      if (all.length) {
        setSuggestions(all);
        setChecked(new Set(all.map((item) => item.emailId)));
      }
      toast.error(error instanceof Error ? error.message : "Muse couldn't organize this folder", provider === "muse" ? { action: { label: "Use 3ʙɪ AI instead", onClick: () => void createPlan("lovable") } } : undefined);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function applyPlan() {
    const approved = (suggestions ?? []).filter((item) => checked.has(item.emailId));
    if (!approved.length) return;
    setBusy(true);
    try {
      const result = { moved: 0, categorized: 0 };
      for (let i = 0; i < approved.length; i += 200) {
        const r = await apply({ data: { suggestions: approved.slice(i, i + 200) } });
        result.moved += r.moved;
        result.categorized += r.categorized;
      }
      toast.success(`Muse organized ${approved.length} message${approved.length === 1 ? "" : "s"}`, {
        description: `${result.moved} moved · ${result.categorized} categorized`,
      });
      onOpenChange(false);
      onApplied();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't apply the organization plan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="secure-electric secure-overlay flex max-h-[90dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-5 pb-4 pt-5 text-left">
          <DialogTitle className="flex items-center gap-2 font-display"><Sparkles className="h-5 w-5 text-primary" /> Organize with Meta Muse</DialogTitle>
          <DialogDescription>{suggestions ? "Review every suggestion before applying it." : `Analyze ${total} message${total === 1 ? "" : "s"} in ${folder}. Nothing changes without your approval.`}</DialogDescription>
        </DialogHeader>
        {suggestions ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            {suggestions.length > 0 && (
              <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="mr-auto">{checked.size} of {suggestions.length} selected</span>
                <Button size="sm" variant="ghost" onClick={() => setChecked(new Set(suggestions.map((s) => s.emailId)))}>Select all</Button>
                <Button size="sm" variant="ghost" onClick={() => setChecked(new Set())}>None</Button>
              </div>
            )}
            {suggestions.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Muse found nothing useful to change.</div>
            ) : (
              <ul className="space-y-2">
                {suggestions.map((item) => (
                  <li key={item.emailId} className="flex gap-3 rounded-md border border-border p-3">
                    <Checkbox
                      className="mt-0.5 h-5 w-5"
                      checked={checked.has(item.emailId)}
                      aria-label={`Include ${item.subject}`}
                      onCheckedChange={(value) => {
                        const next = new Set(checked);
                        value ? next.add(item.emailId) : next.delete(item.emailId);
                        setChecked(next);
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{item.subject}</div>
                      <div className="truncate text-xs text-muted-foreground">{item.fromAddress}</div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        {item.folder && <span className="rounded bg-primary/15 px-2 py-1 text-primary">Move to {folderPath(item.folder, folders)}</span>}
                        {item.category && <span className="rounded bg-muted px-2 py-1">Category: {item.category}</span>}
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">{item.reason}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
            <div>
              <div className="mb-2 text-sm font-medium">What should Muse do?</div>
              <div className="grid grid-cols-3 gap-2">
                {(["cleanup", "categorize", "both"] as const).map((option) => (
                  <Button key={option} type="button" variant={mode === option ? "default" : "outline"} className="h-11 capitalize" disabled={!canMove && option !== "categorize"} onClick={() => setMode(option)}>
                    {option === "both" ? "Both" : option}
                  </Button>
                ))}
              </div>
              {!canMove && <p className="mt-2 text-xs text-muted-foreground">Sent and Drafts can be categorized, but Muse never moves them.</p>}
            </div>
            <div>
              <label htmlFor="muse-instructions" className="mb-2 block text-sm font-medium">Instructions <span className="font-normal text-muted-foreground">(optional)</span></label>
              <Textarea id="muse-instructions" value={instructions} maxLength={1000} onChange={(event) => setInstructions(event.target.value)} placeholder="For example: Archive receipts older than 30 days and group client messages by purpose." className="min-h-28" />
            </div>
          </div>
        )}
        <DialogFooter className="shrink-0 items-center gap-2 border-t border-border px-5 py-4">
          {progress && <span className="mr-auto text-xs text-muted-foreground" aria-live="polite">{progress}</span>}
          {suggestions ? (
            <>
              <Button variant="outline" onClick={() => setSuggestions(null)} disabled={busy}>Back</Button>
              <Button onClick={applyPlan} disabled={busy || checked.size === 0}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Apply {checked.size || ""} suggestion{checked.size === 1 ? "" : "s"}
              </Button>
            </>
          ) : (
            <Button onClick={() => void createPlan()} disabled={busy || total === 0}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Review Muse's plan
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type AttachmentRow = { id: string; filename: string; content_type: string | null; size: number; storage_path: string };
async function loadAttachments(emailId: string): Promise<AttachmentRow[]> {
  const { data, error } = await supabase
    .from("email_attachments")
    .select("id,filename,content_type,size,storage_path")
    .eq("email_id", emailId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

/** Map of alias id → alias address for the signed-in user. */
function useAliasMap() {
  const { data } = useQuery({
    queryKey: ["aliases", "map"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mailbox_aliases").select("id,address");
      if (error) throw error;
      return new Map((data ?? []).map((a) => [a.id, a.address] as const));
    },
  });
  return data ?? new Map<string, string>();
}

/** Every message exchanged with one contact (received from them, or sent to them), newest first. */
function SenderHistory({ email }: { email: EmailRow }) {
  const navigate = useNavigate();
  const aliases = useAliasMap();
  const outgoing = email.folder === "sent" || email.folder === "drafts";
  const contact = (outgoing ? email.to_addresses[0] : email.from_address)?.toLowerCase();
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["history", contact],
    enabled: !!contact,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emails")
        .select("id,folder,custom_folder_id,subject,snippet,created_at,from_address,alias_id")
        .or(`from_address.eq."${contact}",to_addresses.cs.{"${contact}"}`)
        .neq("folder", "drafts")
        .order("created_at", { ascending: false })
        .limit(25);
      if (error) throw error;
      return data;
    },
  });
  if (!contact) return null;
  const others = rows.filter((r) => r.id !== email.id);
  return (
    <section aria-label={`History with ${contact}`} className="mt-8 border-t border-border pt-5">
      <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold">
        <History className="h-4 w-4 text-primary" aria-hidden /> History with {contact}
        <span className="font-normal text-muted-foreground">· {rows.length} message{rows.length === 1 ? "" : "s"}</span>
      </h3>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : others.length === 0 ? (
        <p className="text-sm text-muted-foreground">This is your first message with them.</p>
      ) : (
        <ul className="space-y-1">
          {others.map((r) => {
            const out = r.folder === "sent";
            const via = r.alias_id ? aliases.get(r.alias_id) : null;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => navigate({ to: "/mail/$folder", params: { folder: r.custom_folder_id ?? r.folder }, search: { id: r.id } })}
                  className="flex min-h-11 w-full items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-muted"
                >
                  {out ? (
                    <Send className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-label="You sent" />
                  ) : (
                    <InboxIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-label="Received" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{r.subject || "(no subject)"}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {via ? `via ${via} · ` : ""}
                      {r.snippet}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(r.created_at)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function MessageReader(props: {
  email: EmailListRow;
  onBack: () => void;
  onMove: (f: string) => void;
  onDelete: () => void;
  onSpam: (spam: boolean) => void;
}) {
  const { data: body, isError, refetch } = useQuery(emailBodyOptions(props.email.id));
  if (!body) return (
    <div className="p-4">
      <Button variant="ghost" onClick={props.onBack}><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
      {isError ? (
        <div role="alert" className="mt-4 text-sm">
          Couldn't load this message. <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : <div role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading message…</div>}
    </div>
  );
  return <EmailDetail {...props} email={{ ...props.email, ...body }} />;
}

function EmailDetail({
  email,
  onBack,
  onMove,
  onDelete,
  onSpam,
}: {
  email: EmailRow;
  onBack: () => void;
  onMove: (f: string) => void;
  onDelete: () => void;
  onSpam: (spam: boolean) => void;
}) {
  const qc = useQueryClient();
  const unsubFn = useServerFn(unsubscribe);
  const [unsubBusy, setUnsubBusy] = useState(false);
  const isSpam = email.folder === "spam";
  const { density } = useTheme();
  const canSpam = email.folder === "inbox" || email.folder === "archive";
  async function doUnsubscribe() {
    setUnsubBusy(true);
    try {
      const r = await unsubFn({ data: { emailId: email.id } });
      if (r.method === "link" && r.url) {
        // The address comes from the sender, so it is shown first and only opened when the user chooses to.
        const target = r.url;
        let host = "the sender's website";
        try { host = new URL(target).hostname; } catch { /* keep the generic label */ }
        toast("This sender finishes unsubscribing on their own page.", {
          description: `It opens ${host} in a new tab.`,
          duration: 20000,
          action: { label: "Open page", onClick: () => window.open(target, "_blank", "noopener,noreferrer") },
        });
      } else {
        toast.success(r.method === "one_click" ? "Unsubscribed." : "Unsubscribe request sent.", {
          description: "Still getting mail? Report it as spam to block the sender.",
          action: canSpam ? { label: "Block sender", onClick: () => onSpam(true) } : undefined,
        });
      }
      qc.invalidateQueries({ queryKey: ["emails"] });
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't unsubscribe");
    } finally {
      setUnsubBusy(false);
    }
  }
  const aliasMap = useAliasMap();
  const via = email.alias_id ? aliasMap.get(email.alias_id) : null;
  const compose = useCompose();
  const ai = useServerFn(aiAssist);
  const [insights, setInsights] = useState<{ details: string; reply: string } | null>(null);
  const [busy, setBusy] = useState<"sum" | "reply" | null>(null);
  const { data: attachments = [] } = useQuery({ queryKey: ["attachments", email.id], queryFn: () => loadAttachments(email.id) });
  async function download(a: AttachmentRow) {
    const { data, error } = await supabase.storage.from("attachments").createSignedUrl(a.storage_path, 60, { download: a.filename });
    if (error || !data) return void toast.error("Couldn't open that attachment.");
    window.open(data.signedUrl, "_blank", "noopener");
  }
  async function saveToDrive(a: AttachmentRow) {
    const t = toast.loading(`Saving ${a.filename} to Drive…`);
    try {
      const { data: u } = await supabase.auth.getUser();
      const { data: blob, error } = await supabase.storage.from("attachments").download(a.storage_path);
      if (error || !blob || !u.user) throw new Error(error?.message ?? "Couldn't read attachment");
      await uploadFile(new File([blob], a.filename, { type: a.content_type ?? "" }), a.filename, null, u.user.id);
      toast.success(`Saved ${a.filename} to My Drive`, { id: t });
    } catch (e) {
      toast.error(`Couldn't save to Drive: ${e instanceof Error ? e.message : "error"}`, { id: t });
    }
  }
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
      const { text, provider } = await ai({ data: { mode, input: header + plain.slice(0, 30000) } });
      if (mode === "insights") {
        const [d = "", r = ""] = text.split("===REPLY===");
        const by = provider === "muse" ? "\n\nWritten by Meta Muse" : "";
        setInsights({ details: d.replace(/^\s*\**KEY DETAILS\**:?\s*/i, "").trim() + by, reply: r.trim() });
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

  const ib = "h-11 w-11 md:h-9 md:w-9";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-1 border-b border-border px-2 py-1 md:px-4 md:py-2" role="toolbar" aria-label="Message actions">
        <Button variant="ghost" size="icon" className={`${ib} md:hidden`} aria-label="Back to list" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 px-2 md:h-9"
          aria-label="Reply"
          onClick={() =>
            compose({ to: email.from_address, subject: reSubject, body: quoted, inReplyTo: email.message_id ?? undefined, mailboxId: email.mailbox_id, matchAddresses: [...email.to_addresses, ...email.cc_addresses] })
          }
        >
          <Reply className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Reply</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 px-2 md:h-9"
          aria-label="Forward"
          onClick={() =>
            compose({
              subject: email.subject.startsWith("Fwd:") ? email.subject : `Fwd: ${email.subject}`,
              body: `\n\n---------- Forwarded message ----------\nFrom: ${email.from_address}\nSubject: ${email.subject}\n\n${plain}`,
              mailboxId: email.mailbox_id,
              attachments: attachments.map((a) => ({ path: a.storage_path, filename: a.filename, contentType: a.content_type, size: a.size })),
            })
          }
        >
          <Forward className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Forward</span>
        </Button>
        <Button variant="ghost" size="sm" className="h-11 px-2 md:h-9" aria-label="Summarize and suggest reply" onClick={() => run("insights")} disabled={busy !== null}>
          {busy === "sum" ? <Loader2 className="h-4 w-4 animate-spin sm:mr-1" /> : <Sparkles className="h-4 w-4 sm:mr-1" />}
          <span className="hidden sm:inline">Summarize</span>
        </Button>
        <Button variant="ghost" size="sm" className="hidden h-9 px-2 xl:inline-flex" onClick={() => run("reply")} disabled={busy !== null}>
          {busy === "reply" ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />} Smart reply
        </Button>
        <div className="ml-auto flex gap-1">
          <MoveToFolder onMove={onMove} />
          {isSpam ? (
            <Button variant="ghost" size="sm" className="h-11 px-2 md:h-9" aria-label="Not spam" title="Not spam" onClick={() => onSpam(false)}>
              <ShieldCheck className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Not spam</span>
            </Button>
          ) : canSpam ? (
            <Button variant="ghost" size="icon" className={ib} aria-label="Report spam" title="Report spam" onClick={() => onSpam(true)}>
              <ShieldAlert className="h-4 w-4" />
            </Button>
          ) : null}
          {email.folder === "trash" || email.folder === "archive" ? (
            <Button variant="ghost" size="icon" className={ib} aria-label="Move to inbox" title="Move to inbox" onClick={() => onMove("inbox")}>
              <Undo2 className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" className={ib} aria-label="Archive" title="Archive" onClick={() => onMove("archive")}>
              <Archive className="h-4 w-4" />
            </Button>
          )}
          {email.folder === "trash" ? (
            <Button variant="ghost" size="icon" className={ib} aria-label="Delete forever" title="Delete forever" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" className={ib} aria-label="Move to trash" title="Trash" onClick={() => onMove("trash")}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className={`${ib} xl:hidden`} aria-label="More actions">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => run("reply")} disabled={busy !== null}>
                <Sparkles className="mr-2 h-4 w-4" /> Smart reply
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-24 sm:px-6 md:px-8 md:py-6 lg:pb-6">
        {isSpam && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
            <div>
              <div className="font-semibold">
                {email.spam_reason === "virus"
                  ? "This email carried a virus. Its attachments were removed."
                  : email.spam_reason === "blocked"
                    ? "You blocked this sender."
                    : email.spam_reason === "auth"
                      ? "This email failed sender checks and may be forged."
                      : "This looks like spam."}
              </div>
              <div className="text-muted-foreground">Links in this email are turned off. Don't reply or share personal details.</div>
            </div>
          </div>
        )}
        {!isSpam && email.list_unsubscribe && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm">
            <BellOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="mr-auto">
              {email.unsubscribed_at ? `You unsubscribed on ${new Date(email.unsubscribed_at).toLocaleDateString()}.` : "This is from a mailing list."}
            </span>
            <Button size="sm" variant="outline" className="h-11 md:h-9" onClick={doUnsubscribe} disabled={unsubBusy}>
              {unsubBusy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {email.unsubscribed_at ? "Unsubscribe again" : "Unsubscribe"}
            </Button>
          </div>
        )}
        <h2 className="break-words font-display text-xl font-semibold md:text-2xl">{email.subject || "(no subject)"}</h2>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground" aria-hidden>
            {(email.from_name || email.from_address)[0]?.toUpperCase()}
          </div>
          <div className="mail-reader-meta min-w-0 break-words text-sm">
            <div className="font-semibold">
              {email.from_name || email.from_address}{" "}
              {email.from_name && <span className="font-normal text-muted-foreground">&lt;{email.from_address}&gt;</span>}
            </div>
            <div className="text-muted-foreground">
              to {email.to_addresses.join(", ")}
              {email.cc_addresses.length > 0 && `, cc ${email.cc_addresses.join(", ")}`} ·{" "}
              {new Date(email.created_at).toLocaleString()}
            </div>
            {via && (
              <div className="mail-alias mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium">
                <AtSign className="h-3 w-3" aria-hidden />
                {email.folder === "sent" ? "Sent from alias" : "Received via alias"} {via}
              </div>
            )}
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
        {attachments.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Attachments">
            {attachments.map((a) => (
              <li key={a.id} className="flex">
                <button
                  type="button"
                  onClick={() => download(a)}
                  className="flex min-h-11 max-w-full items-center gap-2 rounded-md border border-border bg-muted px-3 py-2 text-left text-sm hover:border-primary"
                >
                  <Paperclip className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{a.filename}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{fmtSize(a.size)}</span>
                  <Download className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
                <button type="button" onClick={() => void saveToDrive(a)} aria-label={`Save ${a.filename} to Drive`} title="Save to Drive"
                  className="ml-1 inline-flex min-h-11 items-center rounded-md border border-border bg-muted px-3 hover:border-primary">
                  <HardDrive className="h-4 w-4 text-primary" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6">
          {email.html ? (
            // Sandboxed iframe: no scripts, isolated from the app.
            <iframe
              title="Email body"
              sandbox={isSpam ? "" : "allow-popups allow-popups-to-escape-sandbox"}
              srcDoc={`${isSpam ? '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>a{pointer-events:none;color:inherit}</style>' : '<base target="_blank">'}<style>body{margin:0;font-family:sans-serif;background:#fff;color:#111;padding:16px;font-size:${READER_TEXT[density].size}px;line-height:${READER_TEXT[density].lineHeight}}</style>${email.html}`}
              className="mail-email-body h-[70vh] w-full rounded-lg border border-border bg-card"
            />
          ) : (
            <pre className="mail-reader-text whitespace-pre-wrap font-sans text-sm leading-relaxed">{email.text_body}</pre>
          )}
        </div>
        <SenderHistory email={email} />
      </div>
    </div>
  );
}
