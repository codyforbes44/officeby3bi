import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, ChevronRight, Folder, FolderPlus, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { folderName, folderPath, type MailFolder } from "@/lib/mail-folders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function useMailFolders() {
  return useQuery({ queryKey: ["mail-folders"], queryFn: async () => {
    const { data, error } = await supabase.from("mail_folders").select("id,name,parent_id,parent_system").order("name");
    if (error) throw error;
    return data ?? [];
  } });
}

export function FolderTree({ parent = null, mailbox }: { parent?: string | null; mailbox?: string }) {
  const { data: folders = [], error } = useMailFolders();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<{ mode: "create" | "rename" | "delete"; parent: string | null; folder?: MailFolder } | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  function start(mode: "create" | "rename" | "delete", target: string | null, folder?: MailFolder) {
    setName(mode === "rename" ? folder?.name ?? "" : ""); setEdit({ mode, parent: target, folder });
  }
  async function save() {
    if (!edit) return;
    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in to manage folders.");
      if (edit.mode === "delete" && edit.folder) {
        const { error } = await supabase.from("mail_folders").delete().eq("id", edit.folder.id);
        if (error) throw error;
        navigate({ to: "/mail/$folder", params: { folder: "inbox" }, search: mailbox ? { mailbox } : {} });
      } else if (edit.mode === "rename" && edit.folder) {
        const { error } = await supabase.from("mail_folders").update({ name: folderName.parse(name) }).eq("id", edit.folder.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("mail_folders").insert({ owner_id: auth.user.id, name: folderName.parse(name), parent_id: edit.parent && edit.parent !== "inbox" ? edit.parent : null, parent_system: edit.parent === "inbox" ? "inbox" : null });
        if (error) throw error;
      }
      await Promise.all([qc.invalidateQueries({ queryKey: ["mail-folders"] }), qc.invalidateQueries({ queryKey: ["emails"] }), qc.invalidateQueries({ queryKey: ["unread"] })]);
      setEdit(null);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save folder"); }
    finally { setBusy(false); }
  }
  function children(target: string | null) {
    return folders.filter((f) => target === "inbox" ? f.parent_system === "inbox" : target === null ? !f.parent_id && !f.parent_system : f.parent_id === target);
  }
  function render(target: string | null, ancestors = new Set<string>()): React.ReactNode {
    return children(target).filter((f) => !ancestors.has(f.id)).map((f) => {
      const next = new Set(ancestors).add(f.id);
      const expanded = !collapsed.has(f.id);
      return <div key={f.id} className="min-w-0">
        <div className="flex min-w-0 items-center">
          <Button size="icon" variant="ghost" className="h-9 w-7 shrink-0" disabled={!children(f.id).length} aria-label={`${expanded ? "Collapse" : "Expand"} ${f.name}`} onClick={() => setCollapsed((old) => { const n = new Set(old); n.has(f.id) ? n.delete(f.id) : n.add(f.id); return n; })}>
            {children(f.id).length ? expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" /> : <Folder className="h-3 w-3" />}
          </Button>
          <Link to="/mail/$folder" params={{ folder: f.id }} search={mailbox ? { mailbox } : {}} title={folderPath(f.id, folders)} className="flex min-h-11 min-w-0 flex-1 items-center rounded-md px-1 text-sm hover:bg-sidebar-accent lg:min-h-9" activeProps={{ className: "bg-sidebar-accent text-primary font-semibold" }} activeOptions={{ includeSearch: false }}><span className="truncate">{f.name}</span></Link>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-8 shrink-0" aria-label={`Folder actions for ${f.name}`}><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent><DropdownMenuItem onClick={() => start("create", f.id)}><FolderPlus /> Add subfolder</DropdownMenuItem><DropdownMenuItem onClick={() => start("rename", null, f)}><Pencil /> Rename</DropdownMenuItem><DropdownMenuItem onClick={() => start("delete", null, f)}><Trash2 /> Delete folder</DropdownMenuItem></DropdownMenuContent>
          </DropdownMenu>
        </div>
        {expanded && <div className="ml-3 border-l border-sidebar-border pl-1">{render(f.id, next)}</div>}
      </div>;
    });
  }
  return <>
    {render(parent)}
    {error && <p role="alert" className="px-3 text-xs text-destructive">Couldn't load folders.</p>}
    <Button variant="ghost" size="sm" className="min-h-11 justify-start gap-2 text-muted-foreground lg:min-h-9" onClick={() => start("create", parent)}><FolderPlus className="h-4 w-4" />{parent === "inbox" ? "Add Inbox subfolder" : "New folder"}</Button>
    <Dialog open={!!edit} onOpenChange={(open) => { if (!busy && !open) setEdit(null); }}><DialogContent className="secure-electric secure-overlay">
      <DialogHeader><DialogTitle>{edit?.mode === "delete" ? `Delete ${edit.folder?.name}?` : edit?.mode === "rename" ? "Rename folder" : "Create folder"}</DialogTitle><DialogDescription>{edit?.mode === "delete" ? "This folder and its subfolders will be removed. Their messages return to Inbox; no messages are deleted." : edit?.parent ? `Under ${edit.parent === "inbox" ? "Inbox" : folderPath(edit.parent, folders)}` : "Mail folders"}</DialogDescription></DialogHeader>
      {edit?.mode !== "delete" && <Input aria-label="Folder name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && name.trim() && !busy) void save(); }} />}
      <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setEdit(null)}>Cancel</Button><Button variant={edit?.mode === "delete" ? "destructive" : "default"} disabled={busy || (edit?.mode !== "delete" && !name.trim())} onClick={() => void save()}>{busy ? "Saving…" : edit?.mode === "delete" ? "Delete folder" : "Save folder"}</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}

export function MoveToFolder({ onMove }: { onMove: (id: string) => void }) {
  const { data: folders = [] } = useMailFolders();
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-11 w-11 md:h-9 md:w-9" aria-label="Move to folder" title="Move to folder"><Folder className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="max-h-80 max-w-[85vw] overflow-y-auto">
    {[{ id: "inbox", name: "Inbox" }, { id: "archive", name: "Archive" }, { id: "trash", name: "Trash" }].map((f) => <DropdownMenuItem key={f.id} onClick={() => onMove(f.id)}>{f.name}</DropdownMenuItem>)}
    {folders.map((f) => <DropdownMenuItem key={f.id} onClick={() => onMove(f.id)} className="break-words">{folderPath(f.id, folders)}</DropdownMenuItem>)}
  </DropdownMenuContent></DropdownMenu>;
}