import { DrivePicker, type PickedFile } from "@/components/drive/DrivePicker";
import { fetchFileBlob } from "@/lib/drive-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { HardDrive, Loader2, Paperclip, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { aiAssist, sendEmail } from "@/lib/mail.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMailboxes, useProfile } from "./AppShell";

export type ComposeInit = {
  to?: string | undefined;
  cc?: string | undefined;
  subject?: string | undefined;
  body?: string | undefined;
  inReplyTo?: string | undefined;
  draftId?: string | undefined;
  mailboxId?: string | null | undefined;
  matchAddresses?: string[] | undefined;
  attachments?: ComposeAttachment[] | undefined;
};

export type ComposeAttachment = { path: string; filename: string; contentType: string | null; size: number };

const MAX_TOTAL = 10 * 1024 * 1024;
export const fmtSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);

const splitAddrs = (s: string) =>
  s
    .split(/[,;\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);

export function ComposeDialog({ init, onClose }: { init: ComposeInit; onClose: () => void }) {
  const qc = useQueryClient();
  const send = useServerFn(sendEmail);
  const ai = useServerFn(aiAssist);
  const [to, setTo] = useState(init.to ?? "");
  const [cc, setCc] = useState(init.cc ?? "");
  const [subject, setSubject] = useState(init.subject ?? "");
  const [body, setBody] = useState(init.body ?? "");
  const [mailboxId, setMailboxId] = useState<string>(init.mailboxId ?? "");
  const [aliasPick, setAliasPick] = useState<string | null>(null); // null = auto, "" = main address
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState<"send" | "ai" | "draft" | null>(null);
  const [files, setFiles] = useState<ComposeAttachment[]>(init.attachments ?? []);
  const [uploading, setUploading] = useState(0);

  const [picking, setPicking] = useState(false);
  async function addFromDrive(picked: PickedFile[]) {
    setPicking(false);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    for (const f of picked) {
      setUploading((n) => n + 1);
      const blob = await fetchFileBlob(f.id).catch(() => null);
      if (!blob) { setUploading((n) => n - 1); toast.error(`Couldn't attach ${f.name}`); continue; }
      const file = new File([blob], f.name, { type: f.mime ?? "" });
      setUploading((n) => n - 1);
      await addFiles([file]);
    }
  }

  async function addFiles(list: File[] | null) {
    if (!list?.length) return;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    let total = files.reduce((n, f) => n + f.size, 0);
    for (const file of list) {
      if (total + file.size > MAX_TOTAL) {
        toast.error(`${file.name} is too big — attachments can be 10 MB in total.`);
        continue;
      }
      total += file.size;
      const safe = file.name.replace(/[\\/]/g, "_").slice(0, 200);
      const path = `${u.user.id}/outgoing/${crypto.randomUUID()}-${safe}`;
      setUploading((n) => n + 1);
      const { error } = await supabase.storage.from("attachments").upload(path, file, { contentType: file.type || "application/octet-stream" });
      setUploading((n) => n - 1);
      if (error) {
        toast.error(`Couldn't attach ${file.name}: ${error.message}`);
        continue;
      }
      setFiles((f) => [...f, { path, filename: safe, contentType: file.type || null, size: file.size }]);
    }
  }

  const { data: boxes = [] } = useMailboxes();
  const { data: profile } = useProfile();
  const verified = boxes.filter((b) => ["verified", "partially_verified"].includes(b.domains?.status ?? ""));
  const isV = (id?: string | null) => !!id && verified.some((b) => b.id === id);
  const { data: aliases = [] } = useQuery({
    queryKey: ["aliases", "compose"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mailbox_aliases").select("id,address,mailbox_id,domains(name,status)").order("address");
      if (error) throw error;
      return data as unknown as { id: string; address: string; mailbox_id: string; domains: { name: string; status: string } | null }[];
    },
  });
  const vAliases = aliases.filter((a) => ["verified", "partially_verified"].includes(a.domains?.status ?? "") && verified.some((b) => b.id === a.mailbox_id));
  const lowerMatch = (init.matchAddresses ?? []).map((a) => a.toLowerCase());
  const matchedAlias = vAliases.find((a) => lowerMatch.some((m) => m.includes(a.address)));
  const matched = matchedAlias?.mailbox_id ?? verified.find((b) => init.matchAddresses?.some((a) => a.toLowerCase().includes(b.address.toLowerCase())))?.id;
  const selected =
    (isV(mailboxId) ? mailboxId : "") ||
    matched ||
    (isV(profile?.default_mailbox_id) ? profile!.default_mailbox_id! : "") ||
    verified[0]?.id ||
    "";
  const aliasId =
    aliasPick !== null
      ? aliasPick
      : !isV(mailboxId) || mailboxId === matchedAlias?.mailbox_id
        ? (matchedAlias && matchedAlias.mailbox_id === selected ? matchedAlias.id : "")
        : "";
  const fromValue = aliasId ? `a:${aliasId}` : `m:${selected}`;
  const fromAddress = aliasId ? vAliases.find((a) => a.id === aliasId)?.address : boxes.find((b) => b.id === selected)?.address;
  const groups = verified.reduce<Record<string, typeof verified>>((acc, b) => {
    const k = b.domains?.name ?? "";
    (acc[k] ??= []).push(b);
    return acc;
  }, {});

  async function doSend() {
    const toList = splitAddrs(to);
    if (!toList.length) return void toast.error("Add at least one recipient.");
    if (!selected) return void toast.error("Add a verified address first.");
    setBusy("send");
    try {
      await send({
        data: { mailboxId: selected, aliasId: aliasId || undefined, to: toList, cc: splitAddrs(cc), subject, text: body, inReplyTo: init.inReplyTo, draftId: init.draftId, attachments: files },
      });
      toast.success("Sent");
      qc.invalidateQueries({ queryKey: ["emails"] });
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function saveDraft() {
    setBusy("draft");
    const { data: u } = await supabase.auth.getUser();
    const row = {
      owner_id: u.user!.id,
      mailbox_id: selected || null,
      folder: "drafts" as const,
      from_address: fromAddress ?? "",
      to_addresses: splitAddrs(to),
      cc_addresses: splitAddrs(cc),
      subject,
      text_body: body,
      snippet: body.slice(0, 160),
      read: true,
    };
    const res = init.draftId
      ? await supabase.from("emails").update(row).eq("id", init.draftId).select("id").single()
      : await supabase.from("emails").insert(row).select("id").single();
    const error = res.error;
    if (!error && res.data) {
      await supabase.from("email_attachments").delete().eq("email_id", res.data.id);
      if (files.length)
        await supabase.from("email_attachments").insert(
          files.map((f) => ({ email_id: res.data.id, owner_id: u.user!.id, filename: f.filename, content_type: f.contentType, size: f.size, storage_path: f.path })),
        );
    }
    setBusy(null);
    if (error) return void toast.error(error.message);
    toast.success("Draft saved");
    qc.invalidateQueries({ queryKey: ["emails"] });
    onClose();
  }

  async function aiDraft() {
    if (!prompt.trim()) return;
    setBusy("ai");
    try {
      const { text } = await ai({ data: { mode: "draft", input: prompt } });
      setBody(text);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compose-title"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="secure-electric secure-overlay fixed inset-0 z-50 flex flex-col bg-popover pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] sm:inset-auto sm:bottom-4 sm:right-4 sm:max-h-[calc(100dvh-2rem)] sm:w-[560px] sm:max-w-[calc(100vw-2rem)] sm:rounded-lg sm:border sm:border-border sm:p-0"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-2 py-1 sm:px-4 sm:py-2">
        <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground sm:order-last sm:h-9 sm:w-9" aria-label="Close">
          <X className="h-5 w-5 sm:h-4 sm:w-4" />
        </button>
        <span id="compose-title" className="mr-auto font-display font-semibold sm:mr-0">New message</span>
        <Button className="h-10 sm:hidden" onClick={doSend} disabled={busy !== null}>
          {busy === "send" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 sm:p-4">
        {verified.length === 0 ? (
          <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
            You need a verified address to send.{" "}
            <Link to="/domains" className="text-primary underline" onClick={onClose}>
              Set up a domain
            </Link>
          </p>
        ) : (
          <select
            value={fromValue}
            onChange={(e) => {
              const [kind, id = ""] = e.target.value.split(":");
              if (kind === "a") {
                const al = vAliases.find((a) => a.id === id);
                if (al) setMailboxId(al.mailbox_id);
                setAliasPick(id);
              } else {
                setMailboxId(id);
                setAliasPick("");
              }
            }}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {Object.entries(groups).map(([domain, list]) => (
              <optgroup key={domain} label={domain}>
                {list.map((b) => (
                  <option key={b.id} value={`m:${b.id}`}>
                    From: {b.display_name ? `${b.display_name} <${b.address}>` : b.address}
                  </option>
                ))}
              </optgroup>
            ))}
            {vAliases.length > 0 && (
              <optgroup label="Aliases">
                {vAliases.map((a) => {
                  const owner = verified.find((b) => b.id === a.mailbox_id);
                  return (
                    <option key={a.id} value={`a:${a.id}`}>
                      From: {owner?.display_name ? `${owner.display_name} <${a.address}>` : a.address} (alias of {owner?.address})
                    </option>
                  );
                })}
              </optgroup>
            )}
          </select>
        )}
        <Input placeholder="To" value={to} onChange={(e) => setTo(e.target.value)} />
        <Input placeholder="Cc" value={cc} onChange={(e) => setCc(e.target.value)} />
        <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Textarea rows={10} placeholder="Write your message…" value={body} onChange={(e) => setBody(e.target.value)} />
        {(files.length > 0 || uploading > 0) && (
          <ul className="flex flex-wrap gap-2" aria-label="Attachments">
            {files.map((f) => (
              <li key={f.path} className="flex max-w-full items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 text-xs">
                <Paperclip className="h-3 w-3 shrink-0" />
                <span className="truncate">{f.filename}</span>
                <span className="text-muted-foreground">{fmtSize(f.size)}</span>
                <button
                  type="button"
                  className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground"
                  aria-label={`Remove ${f.filename}`}
                  onClick={() => setFiles((l) => l.filter((x) => x.path !== f.path))}
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
            {uploading > 0 && (
              <li className="flex items-center gap-1 px-2 py-1 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> Uploading…
              </li>
            )}
          </ul>
        )}
        <div className="flex gap-2">
          <Input
            placeholder="Ask AI to draft… e.g. 'decline the meeting politely'"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), aiDraft())}
          />
          <Button variant="secondary" onClick={aiDraft} disabled={busy !== null}>
            {busy === "ai" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" onClick={saveDraft} disabled={busy !== null || uploading > 0}>
            Save draft
          </Button>
          <Button type="button" variant="ghost" className="px-3" onClick={() => setPicking(true)} aria-label="Attach from Drive">
            <HardDrive className="h-4 w-4" /> <span className="hidden sm:inline">Drive</span>
          </Button>
          {picking && <DrivePicker maxBytes={MAX_TOTAL - files.reduce((n, f) => n + f.size, 0)} onClose={() => setPicking(false)} onPick={(p) => void addFromDrive(p)} />}
          <label className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-md px-3 text-sm hover:bg-accent" aria-label="Attach files">
            <Paperclip className="h-4 w-4" /> <span className="hidden sm:inline">Attach</span>
            <input
              type="file"
              multiple
              className="sr-only"
              onChange={(e) => {
                void addFiles(e.target.files ? Array.from(e.target.files) : null);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <Button onClick={doSend} disabled={busy !== null || uploading > 0}>
          {busy === "send" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send
        </Button>
      </div>
    </div>
  );
}
