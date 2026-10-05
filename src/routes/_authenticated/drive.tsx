import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ChevronRight, Clock, Copy, Download, File as FileIcon, FileText, Film, Folder, FolderInput, FolderPlus, HardDrive, Image as ImageIcon,
  LayoutGrid, Link2, List, MoreVertical, Music, Pencil, RotateCcw, Search, Share2, Star, Trash2, Upload, Users, X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  copyFile, createFolder, deleteForever, downloadItems, fmtBytes, ITEM_COLS, officeViewer, previewKind, signedUrl, uploadFile, type DriveItem,
} from "@/lib/drive-client";
import { createLink, listShares, sharedWithMe, shareItem } from "@/lib/drive.functions";

const search = z.object({
  view: z.enum(["my", "shared", "recent", "starred", "trash"]).optional(),
  f: z.string().uuid().optional(),
  q: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/drive")({
  validateSearch: search,
  head: () => ({ meta: [{ title: "Drive — 3ʙɪ Drive" }, { name: "description", content: "Store, preview and share your files with 3ʙɪ Drive." }] }),
  component: DrivePage,
});

type Row = DriveItem & { role?: string; ownerEmail?: string };
type Sort = "name" | "updated" | "size";
const VIEWS = [
  { v: "my", label: "My Drive", icon: HardDrive },
  { v: "shared", label: "Shared with me", icon: Users },
  { v: "recent", label: "Recent", icon: Clock },
  { v: "starred", label: "Starred", icon: Star },
  { v: "trash", label: "Trash", icon: Trash2 },
] as const;

function iconFor(it: DriveItem) {
  if (it.kind === "folder") return Folder;
  const k = previewKind(it.name, it.mime);
  return k === "image" ? ImageIcon : k === "video" ? Film : k === "audio" ? Music : k === "pdf" || k === "text" || k === "office" ? FileText : FileIcon;
}

function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: async () => (await supabase.auth.getUser()).data.user!, staleTime: Infinity });
}

function DrivePage() {
  const { view = "my", f, q } = Route.useSearch();
  const navigate = useNavigate({ from: "/drive" });
  const qc = useQueryClient();
  const { data: me } = useMe();
  const fetchShared = useServerFn(sharedWithMe);
  const [layout, setLayout] = useState<"grid" | "list">(() => "list");
  const [sort, setSort] = useState<Sort>("name");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [uploads, setUploads] = useState<{ id: string; name: string; p: number }[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [dialog, setDialog] = useState<
    | { t: "folder" } | { t: "rename"; it: Row } | { t: "move"; items: Row[] } | { t: "share"; it: Row } | { t: "link"; it: Row } | { t: "preview"; it: Row }
    | null
  >(null);
  const [qInput, setQInput] = useState(q ?? "");
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  useEffect(() => { const l = localStorage.getItem("drive-layout"); if (l === "grid" || l === "list") setLayout(l); }, []);
  useEffect(() => setSelected(new Set()), [view, f, q]);
  useEffect(() => setQInput(q ?? ""), [q]);

  const key = ["drive", view, f ?? null, q ?? null];
  const { data: items = [], isLoading } = useQuery({
    queryKey: key,
    enabled: !!me,
    queryFn: async (): Promise<Row[]> => {
      if (q) {
        const { data, error } = await supabase.from("drive_items").select(ITEM_COLS).ilike("name", `%${q.replace(/[%_]/g, "")}%`).is("trashed_at", null).limit(200);
        if (error) throw error;
        return data as Row[];
      }
      if (view === "shared" && !f) return (await fetchShared()) as Row[];
      if (view === "trash") {
        const { data, error } = await supabase.from("drive_items").select(ITEM_COLS).eq("owner_id", me!.id).not("trashed_at", "is", null).order("trashed_at", { ascending: false });
        if (error) throw error;
        return data as Row[];
      }
      if (view === "recent") {
        const { data, error } = await supabase.from("drive_items").select(ITEM_COLS).eq("kind", "file").is("trashed_at", null).order("updated_at", { ascending: false }).limit(100);
        if (error) throw error;
        return data as Row[];
      }
      if (view === "starred") {
        const { data, error } = await supabase.from("drive_items").select(ITEM_COLS).eq("starred", true).is("trashed_at", null);
        if (error) throw error;
        return data as Row[];
      }
      let query = supabase.from("drive_items").select(ITEM_COLS).is("trashed_at", null);
      query = f ? query.eq("parent_id", f) : query.is("parent_id", null).eq("owner_id", me!.id);
      const { data, error } = await query.limit(2000);
      if (error) throw error;
      return data as Row[];
    },
  });

  const { data: trail = [] } = useQuery({
    queryKey: ["drive-trail", f ?? null],
    enabled: !!f,
    queryFn: async () => {
      const out: { id: string; name: string; owner_id: string }[] = [];
      let id: string | null = f!;
      for (let i = 0; id && i < 30; i++) {
        const { data } = await supabase.from("drive_items").select("id,name,parent_id,owner_id").eq("id", id).maybeSingle();
        if (!data) break; // ancestors not shared with me
        out.unshift(data);
        id = data.parent_id;
      }
      return out;
    },
  });
  const currentFolder = f ? trail[trail.length - 1] : undefined;
  const folderOwner = f ? currentFolder?.owner_id : me?.id;

  const { data: used = 0 } = useQuery({
    queryKey: ["drive-used"],
    enabled: !!me,
    queryFn: async () => {
      const { data } = await supabase.from("drive_items").select("size").eq("owner_id", me!.id).eq("kind", "file").limit(10000);
      return (data ?? []).reduce((n, r) => n + Number(r.size), 0);
    },
  });

  const sorted = useMemo(() => {
    const arr = [...items];
    arr.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      if (sort === "size") return b.size - a.size;
      if (sort === "updated") return b.updated_at.localeCompare(a.updated_at);
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });
    return view === "recent" ? items : arr;
  }, [items, sort, view]);

  const refresh = () => { void qc.invalidateQueries({ queryKey: ["drive"] }); void qc.invalidateQueries({ queryKey: ["drive-used"] }); };
  const canUpload = view === "my" || (view === "shared" && !!f);
  const inTrash = view === "trash";
  const isMine = (it: Row) => it.owner_id === me?.id;
  const canEdit = (it: Row) => isMine(it) || it.role === "editor" || (view === "shared" && !!f);

  async function runUploads(list: { file: File; rel?: string }[]) {
    if (!me || !folderOwner || !list.length) return;
    const folders = new Map<string, string | null>([["", f ?? null]]);
    async function folderFor(rel?: string) {
      const parts = (rel ?? "").split("/").slice(0, -1);
      let path = "";
      let parent = f ?? null;
      for (const p of parts) {
        path = path ? `${path}/${p}` : p;
        if (!folders.has(path)) folders.set(path, await createFolder(p, parent, folderOwner!));
        parent = folders.get(path)!;
      }
      return parent;
    }
    let ok = 0;
    for (const { file, rel } of list) {
      const uid = crypto.randomUUID();
      setUploads((u) => [...u, { id: uid, name: file.name, p: 0 }]);
      try {
        const parent = await folderFor(rel);
        await uploadFile(file, file.name, parent, folderOwner, (p) => setUploads((u) => u.map((x) => (x.id === uid ? { ...x, p } : x))));
        ok++;
      } catch (e) {
        toast.error(`Couldn't upload ${file.name}: ${e instanceof Error ? e.message : "error"}`);
      } finally {
        setUploads((u) => u.filter((x) => x.id !== uid));
        refresh();
      }
    }
    if (ok) toast.success(`Uploaded ${ok} file${ok > 1 ? "s" : ""}`);
  }

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (!canUpload) return;
    const out: { file: File; rel?: string }[] = [];
    const walk = async (entry: any, prefix: string): Promise<void> => {
      if (entry.isFile) {
        const file: File = await new Promise((res, rej) => entry.file(res, rej));
        out.push({ file, rel: prefix + file.name });
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        let batch: any[];
        do {
          batch = await new Promise((res, rej) => reader.readEntries(res, rej));
          for (const c of batch) await walk(c, `${prefix}${entry.name}/`);
        } while (batch.length);
      }
    };
    const entries = Array.from(e.dataTransfer.items).map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
    if (entries.length) for (const en of entries) await walk(en, "");
    else for (const file of Array.from(e.dataTransfer.files)) out.push({ file });
    void runUploads(out);
  }

  async function act(label: string, fn: () => Promise<unknown>) {
    try { await fn(); refresh(); } catch (e) { toast.error(`${label}: ${e instanceof Error ? e.message : "failed"}`); }
  }
  const setStar = (its: Row[], v: boolean) => act("Couldn't star", async () => {
    const { error } = await supabase.from("drive_items").update({ starred: v }).in("id", its.map((i) => i.id));
    if (error) throw error;
  });
  const trash = (its: Row[]) => act("Couldn't move to trash", async () => {
    const { error } = await supabase.from("drive_items").update({ trashed_at: new Date().toISOString() }).in("id", its.map((i) => i.id));
    if (error) throw error;
    toast.success(`Moved ${its.length} item${its.length > 1 ? "s" : ""} to Trash`, {
      action: { label: "Undo", onClick: () => void act("Couldn't undo", async () => { await supabase.from("drive_items").update({ trashed_at: null }).in("id", its.map((i) => i.id)); }) },
    });
  });
  const restore = (its: Row[]) => act("Couldn't restore", async () => {
    const { error } = await supabase.from("drive_items").update({ trashed_at: null }).in("id", its.map((i) => i.id));
    if (error) throw error;
    toast.success("Restored");
  });
  const destroy = (its: Row[]) => {
    if (!confirm(`Delete ${its.length} item${its.length > 1 ? "s" : ""} forever? This can't be undone.`)) return;
    void act("Couldn't delete", async () => { for (const it of its) await deleteForever(it.id); toast.success("Deleted forever"); });
  };
  const download = (its: Row[]) => act("Couldn't download", async () => {
    const t = its.length > 1 || its[0]?.kind === "folder" ? toast.loading("Preparing ZIP…") : undefined;
    try { await downloadItems(its); } finally { if (t) toast.dismiss(t); }
  });
  const copy = (it: Row) => act("Couldn't copy", async () => { await copyFile(it, it.owner_id, it.parent_id); toast.success("Copy made"); });

  function open(it: Row) {
    if (inTrash) return;
    if (it.kind === "folder") void navigate({ search: { view: view === "my" || isMine(it) ? "my" : "shared", f: it.id } });
    else setDialog({ t: "preview", it });
  }

  const selItems = sorted.filter((i) => selected.has(i.id));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  function Menu({ it }: { it: Row }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={`Actions for ${it.name}`} onClick={(e) => e.stopPropagation()}>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          {inTrash ? (
            <>
              <DropdownMenuItem onSelect={() => restore([it])}><RotateCcw className="mr-2 h-4 w-4" /> Restore</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => destroy([it])} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete forever</DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => download([it])}><Download className="mr-2 h-4 w-4" /> Download</DropdownMenuItem>
              {isMine(it) && <DropdownMenuItem onSelect={() => setDialog({ t: "share", it })}><Share2 className="mr-2 h-4 w-4" /> Share</DropdownMenuItem>}
              {isMine(it) && <DropdownMenuItem onSelect={() => setDialog({ t: "link", it })}><Link2 className="mr-2 h-4 w-4" /> Get public link</DropdownMenuItem>}
              {canEdit(it) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setDialog({ t: "rename", it })}><Pencil className="mr-2 h-4 w-4" /> Rename</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setDialog({ t: "move", items: [it] })}><FolderInput className="mr-2 h-4 w-4" /> Move</DropdownMenuItem>
                  {it.kind === "file" && <DropdownMenuItem onSelect={() => copy(it)}><Copy className="mr-2 h-4 w-4" /> Make a copy</DropdownMenuItem>}
                  <DropdownMenuItem onSelect={() => setStar([it], !it.starred)}><Star className="mr-2 h-4 w-4" /> {it.starred ? "Remove star" : "Star"}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => trash([it])} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Move to Trash</DropdownMenuItem>
                </>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const title = q ? `Results for “${q}”` : VIEWS.find((v) => v.v === view)!.label;

  return (
    <AppShell>
      <div
        className={`flex h-full min-h-0 flex-col ${dragOver ? "ring-2 ring-inset ring-primary" : ""}`}
        onDragOver={(e) => { if (canUpload && e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true); } }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setDragOver(false); }}
        onDrop={onDrop}
      >
        <header className="space-y-3 border-b border-border p-3 md:p-4">
          <div className="flex items-center gap-2">
            <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); void navigate({ search: { view, q: qInput.trim() || undefined } }); }}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Search Drive" className="h-10 pl-9" aria-label="Search Drive" />
              {q && <button type="button" aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1" onClick={() => void navigate({ search: { view } })}><X className="h-4 w-4" /></button>}
            </form>
            {canUpload && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button className="h-10"><Upload className="mr-1 h-4 w-4" /> New</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setDialog({ t: "folder" })}><FolderPlus className="mr-2 h-4 w-4" /> New folder</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => fileInput.current?.click()}><Upload className="mr-2 h-4 w-4" /> Upload files</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => folderInput.current?.click()}><FolderInput className="mr-2 h-4 w-4" /> Upload folder</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <input ref={fileInput} type="file" multiple className="sr-only" onChange={(e) => { void runUploads(Array.from(e.target.files ?? []).map((file) => ({ file }))); e.target.value = ""; }} />
            <input ref={folderInput} type="file" multiple className="sr-only" {...({ webkitdirectory: "" } as any)}
              onChange={(e) => { void runUploads(Array.from(e.target.files ?? []).map((file) => ({ file, rel: (file as any).webkitRelativePath || file.name }))); e.target.value = ""; }} />
          </div>
          <nav className="-mx-1 flex gap-1 overflow-x-auto" aria-label="Drive sections">
            {VIEWS.map(({ v, label, icon: I }) => (
              <Link key={v} to="/drive" search={{ view: v }}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${view === v && !f && !q ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
                <I className="h-3.5 w-3.5" /> {label}
              </Link>
            ))}
            <span className="ml-auto hidden shrink-0 items-center px-2 text-xs text-muted-foreground sm:flex">{fmtBytes(used)} used</span>
          </nav>
        </header>

        <div className="flex flex-wrap items-center gap-2 px-3 py-2 md:px-4">
          <h1 className="flex min-w-0 flex-1 items-center gap-1 font-display text-lg font-semibold">
            {f ? (
              <>
                <Link to="/drive" search={{ view: currentFolder && currentFolder.owner_id === me?.id ? "my" : "shared" }} className="shrink-0 text-muted-foreground hover:text-foreground">
                  {currentFolder && currentFolder.owner_id !== me?.id ? "Shared" : "My Drive"}
                </Link>
                {trail.map((t) => (
                  <span key={t.id} className="flex min-w-0 items-center gap-1">
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <Link to="/drive" search={{ view, f: t.id }} className="truncate hover:text-primary">{t.name}</Link>
                  </span>
                ))}
              </>
            ) : title}
          </h1>
          {selItems.length > 0 ? (
            <div className="flex items-center gap-1">
              <span className="mr-1 text-sm text-muted-foreground">{selItems.length} selected</span>
              {inTrash ? (
                <>
                  <Button size="sm" variant="ghost" onClick={() => restore(selItems)}><RotateCcw className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => destroy(selItems)} aria-label="Delete forever"><Trash2 className="h-4 w-4" /></Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="ghost" aria-label="Download selected" onClick={() => download(selItems)}><Download className="h-4 w-4" /></Button>
                  {selItems.every(canEdit) && (
                    <>
                      <Button size="sm" variant="ghost" aria-label="Move selected" onClick={() => setDialog({ t: "move", items: selItems })}><FolderInput className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" aria-label="Star selected" onClick={() => setStar(selItems, true)}><Star className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" aria-label="Trash selected" onClick={() => trash(selItems)}><Trash2 className="h-4 w-4" /></Button>
                    </>
                  )}
                </>
              )}
              <Button size="sm" variant="ghost" aria-label="Clear selection" onClick={() => setSelected(new Set())}><X className="h-4 w-4" /></Button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {inTrash && items.length > 0 && <Button size="sm" variant="ghost" onClick={() => destroy(items)}>Empty Trash</Button>}
              <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
                <SelectTrigger className="h-9 w-[110px]" aria-label="Sort"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="updated">Modified</SelectItem>
                  <SelectItem value="size">Size</SelectItem>
                </SelectContent>
              </Select>
              <Button size="icon" variant="ghost" className="h-9 w-9" aria-label={layout === "grid" ? "List view" : "Grid view"}
                onClick={() => { const l = layout === "grid" ? "list" : "grid"; setLayout(l); localStorage.setItem("drive-layout", l); }}>
                {layout === "grid" ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
              </Button>
            </div>
          )}
        </div>
        {inTrash && <p className="px-4 pb-2 text-xs text-muted-foreground">Items in Trash are deleted forever after 30 days.</p>}

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-24 md:px-4">
          {isLoading ? (
            <p className="p-6 text-sm text-muted-foreground">Loading…</p>
          ) : sorted.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-12 text-center text-muted-foreground">
              <HardDrive className="h-10 w-10 text-primary" />
              <p>{q ? "Nothing matches that search." : inTrash ? "Trash is empty." : view === "shared" && !f ? "Nothing has been shared with you yet." : canUpload ? "Drop files here, or use New to upload." : "Nothing here yet."}</p>
            </div>
          ) : layout === "list" ? (
            <ul className="divide-y divide-border" aria-label="Files">
              {sorted.map((it) => {
                const I = iconFor(it);
                return (
                  <li key={it.id} className={`flex items-center gap-2 py-1 pl-1 ${selected.has(it.id) ? "bg-primary/10" : ""}`}>
                    <Checkbox checked={selected.has(it.id)} onCheckedChange={() => toggle(it.id)} aria-label={`Select ${it.name}`} />
                    <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md px-2 text-left hover:bg-accent" onClick={() => open(it)}>
                      <I className={`h-5 w-5 shrink-0 ${it.kind === "folder" ? "text-primary" : "text-muted-foreground"}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 truncate text-sm font-medium">{it.name}{it.starred && <Star className="h-3 w-3 shrink-0 fill-primary text-primary" />}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {it.ownerEmail ? `${it.ownerEmail} · ` : ""}{new Date(it.updated_at).toLocaleDateString()}{it.kind === "file" ? ` · ${fmtBytes(it.size)}` : ""}
                        </span>
                      </span>
                    </button>
                    <Menu it={it} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" aria-label="Files">
              {sorted.map((it) => <GridCard key={it.id} it={it} selected={selected.has(it.id)} onToggle={() => toggle(it.id)} onOpen={() => open(it)} menu={<Menu it={it} />} />)}
            </ul>
          )}
        </div>

        {uploads.length > 0 && (
          <div className="fixed bottom-4 right-4 z-40 w-72 space-y-2 rounded-lg border border-border bg-card p-3 shadow-lg" role="status">
            <div className="text-sm font-semibold">Uploading {uploads.length}…</div>
            {uploads.slice(0, 5).map((u) => (
              <div key={u.id}>
                <div className="truncate text-xs">{u.name}</div>
                <div className="h-1.5 overflow-hidden rounded bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${Math.round(u.p * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        )}
      </div>

      {dialog?.t === "folder" && (
        <NameDialog title="New folder" initial="Untitled folder" onClose={() => setDialog(null)}
          onSave={(n) => act("Couldn't create folder", () => createFolder(n, f ?? null, folderOwner!))} />
      )}
      {dialog?.t === "rename" && (
        <NameDialog title="Rename" initial={dialog.it.name} onClose={() => setDialog(null)}
          onSave={(n) => act("Couldn't rename", async () => { const { error } = await supabase.from("drive_items").update({ name: n }).eq("id", dialog.it.id); if (error) throw error; })} />
      )}
      {dialog?.t === "move" && <MoveDialog items={dialog.items} onClose={() => setDialog(null)} onDone={refresh} />}
      {dialog?.t === "share" && <ShareDialog it={dialog.it} onClose={() => setDialog(null)} />}
      {dialog?.t === "link" && <LinkDialog it={dialog.it} onClose={() => setDialog(null)} />}
      {dialog?.t === "preview" && <PreviewDialog it={dialog.it} onClose={() => setDialog(null)} onDownload={() => download([dialog.it])} />}
    </AppShell>
  );
}

function GridCard({ it, selected, onToggle, onOpen, menu }: { it: Row; selected: boolean; onToggle: () => void; onOpen: () => void; menu: React.ReactNode }) {
  const I = iconFor(it);
  const isImg = it.kind === "file" && previewKind(it.name, it.mime) === "image" && it.size < 15 * 1024 * 1024;
  const { data: thumb } = useQuery({ queryKey: ["drive-thumb", it.id], enabled: isImg, staleTime: 50 * 60_000, queryFn: () => signedUrl(it.storage_path!) });
  return (
    <li className={`group relative overflow-hidden rounded-lg border bg-card ${selected ? "border-primary" : "border-border"}`}>
      <button type="button" onClick={onOpen} className="flex aspect-[4/3] w-full items-center justify-center bg-muted" aria-label={`Open ${it.name}`}>
        {thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" /> : <I className={`h-10 w-10 ${it.kind === "folder" ? "text-primary" : "text-muted-foreground"}`} />}
      </button>
      <div className="absolute left-2 top-2"><Checkbox checked={selected} onCheckedChange={onToggle} aria-label={`Select ${it.name}`} className="bg-background" /></div>
      <div className="flex items-center gap-1 p-2">
        <span className="min-w-0 flex-1 truncate text-sm">{it.name}</span>
        {menu}
      </div>
    </li>
  );
}

function NameDialog({ title, initial, onSave, onClose }: { title: string; initial: string; onSave: (n: string) => Promise<unknown>; onClose: () => void }) {
  const [name, setName] = useState(initial);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <form onSubmit={async (e) => { e.preventDefault(); const n = name.trim(); if (!n) return; await onSave(n); onClose(); }}>
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={255} aria-label="Name" onFocus={(e) => e.target.select()} />
          <DialogFooter className="mt-4"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MoveDialog({ items, onClose, onDone }: { items: Row[]; onClose: () => void; onDone: () => void }) {
  const owner = items[0]!.owner_id;
  const [target, setTarget] = useState<string>("root");
  const { data: me } = useMe();
  const { data: folders = [] } = useQuery({
    queryKey: ["drive-folders", owner],
    queryFn: async () => {
      const { data } = await supabase.from("drive_items").select("id,name,parent_id").eq("owner_id", owner).eq("kind", "folder").is("trashed_at", null).limit(2000);
      const rows = data ?? [];
      const byId = new Map(rows.map((r) => [r.id, r]));
      const path = (r: { id: string; name: string; parent_id: string | null }, d = 0): string => (r.parent_id && byId.has(r.parent_id) && d < 30 ? `${path(byId.get(r.parent_id)!, d + 1)} / ${r.name}` : r.name);
      const moving = new Set(items.map((i) => i.id));
      const insideMoving = (r: { id: string; parent_id: string | null }, d = 0): boolean => moving.has(r.id) || (!!r.parent_id && byId.has(r.parent_id) && d < 30 && insideMoving(byId.get(r.parent_id)!, d + 1));
      return rows.filter((r) => !insideMoving(r)).map((r) => ({ id: r.id, label: path(r) })).sort((a, b) => a.label.localeCompare(b.label));
    },
  });
  async function save() {
    const { error } = await supabase.from("drive_items").update({ parent_id: target === "root" ? null : target }).in("id", items.map((i) => i.id));
    if (error) return void toast.error(`Couldn't move: ${error.message}`);
    toast.success("Moved");
    onDone();
    onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Move {items.length > 1 ? `${items.length} items` : `“${items[0]!.name}”`}</DialogTitle></DialogHeader>
        <ul className="max-h-80 space-y-1 overflow-y-auto" role="listbox" aria-label="Destination">
          {owner === me?.id && (
            <li><button type="button" onClick={() => setTarget("root")} className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm ${target === "root" ? "bg-primary/15 text-primary" : "hover:bg-accent"}`}><HardDrive className="h-4 w-4" /> My Drive</button></li>
          )}
          {folders.map((fo) => (
            <li key={fo.id}><button type="button" onClick={() => setTarget(fo.id)} className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm ${target === fo.id ? "bg-primary/15 text-primary" : "hover:bg-accent"}`}><Folder className="h-4 w-4 shrink-0" /> <span className="truncate">{fo.label}</span></button></li>
          ))}
        </ul>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Move here</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ShareDialog({ it, onClose }: { it: Row; onClose: () => void }) {
  const share = useServerFn(shareItem);
  const list = useServerFn(listShares);
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [busy, setBusy] = useState(false);
  const { data: shares = [] } = useQuery({ queryKey: ["drive-shares", it.id], queryFn: () => list({ data: { itemId: it.id } }) });
  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await share({ data: { itemId: it.id, email, role } });
      toast.success(`Shared with ${email}`);
      setEmail("");
      void qc.invalidateQueries({ queryKey: ["drive-shares", it.id] });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't share"); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    const { error } = await supabase.from("drive_shares").delete().eq("id", id);
    if (error) return void toast.error(error.message);
    void qc.invalidateQueries({ queryKey: ["drive-shares", it.id] });
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Share “{it.name}”</DialogTitle></DialogHeader>
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
          <Input type="email" required placeholder="Their 3ʙɪ account email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
          <Select value={role} onValueChange={(v) => setRole(v as "viewer" | "editor")}>
            <SelectTrigger className="sm:w-28" aria-label="Access"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="viewer">Viewer</SelectItem><SelectItem value="editor">Editor</SelectItem></SelectContent>
          </Select>
          <Button type="submit" disabled={busy}>Share</Button>
        </form>
        <ul className="space-y-1">
          {shares.map((s) => (
            <li key={s.id} className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{s.email}</span>
              <span className="text-xs capitalize text-muted-foreground">{s.role}</span>
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Stop sharing with ${s.email}`} onClick={() => remove(s.id)}><X className="h-4 w-4" /></Button>
            </li>
          ))}
          {!shares.length && <li className="text-sm text-muted-foreground">Not shared with anyone yet.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function LinkDialog({ it, onClose }: { it: Row; onClose: () => void }) {
  const create = useServerFn(createLink);
  const qc = useQueryClient();
  const [password, setPassword] = useState("");
  const [expires, setExpires] = useState("");
  const [allowDownload, setAllowDownload] = useState(true);
  const [url, setUrl] = useState<string | null>(null);
  const { data: links = [] } = useQuery({
    queryKey: ["drive-links", it.id],
    queryFn: async () => (await supabase.from("drive_links").select("id,created_at,expires_at,allow_download,password_hash,revoked_at").eq("item_id", it.id).is("revoked_at", null).order("created_at", { ascending: false })).data ?? [],
  });
  async function make() {
    try {
      const { token } = await create({ data: { itemId: it.id, password: password || undefined, expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : undefined, allowDownload } });
      const u = `${window.location.origin}/s/${token}`;
      setUrl(u);
      await navigator.clipboard?.writeText(u).catch(() => {});
      toast.success("Link created and copied");
      void qc.invalidateQueries({ queryKey: ["drive-links", it.id] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't create link"); }
  }
  async function revoke(id: string) {
    await supabase.from("drive_links").update({ revoked_at: new Date().toISOString() }).eq("id", id);
    void qc.invalidateQueries({ queryKey: ["drive-links", it.id] });
    toast.success("Link turned off");
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Public link for “{it.name}”</DialogTitle></DialogHeader>
        {url ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Anyone with this link can open it. Copy it now — for privacy it won't be shown again.</p>
            <div className="flex gap-2"><Input readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Link" /><Button onClick={() => navigator.clipboard?.writeText(url).then(() => toast.success("Copied"))}>Copy</Button></div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1"><Label htmlFor="lp">Password (optional)</Label><Input id="lp" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={4} /></div>
            <div className="space-y-1"><Label htmlFor="le">Expires on (optional)</Label><Input id="le" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} /></div>
            <div className="flex items-center justify-between"><Label htmlFor="ld">Allow downloads</Label><Switch id="ld" checked={allowDownload} onCheckedChange={setAllowDownload} /></div>
            <Button className="w-full" onClick={make} disabled={!!password && password.length < 4}>Create link</Button>
          </div>
        )}
        {links.length > 0 && (
          <div className="space-y-1 border-t border-border pt-3">
            <div className="text-sm font-semibold">Active links</div>
            {links.map((l) => (
              <div key={l.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate text-muted-foreground">
                  Made {new Date(l.created_at).toLocaleDateString()}{l.expires_at ? ` · expires ${new Date(l.expires_at).toLocaleDateString()}` : ""}{l.password_hash ? " · password" : ""}{!l.allow_download ? " · view only" : ""}
                </span>
                <Button size="sm" variant="ghost" onClick={() => revoke(l.id)}>Turn off</Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FilePreview({ name, mime, url }: { name: string; mime: string | null; url: string | null }) {
  const kind = previewKind(name, mime);
  const { data: text } = useQuery({ queryKey: ["drive-text", url], enabled: kind === "text" && !!url, queryFn: async () => (await (await fetch(url!)).text()).slice(0, 200_000) });
  if (!url) return <p className="p-6 text-center text-sm text-muted-foreground">Loading…</p>;
  if (kind === "image") return <img src={url} alt={name} className="mx-auto max-h-[70vh] object-contain" />;
  if (kind === "video") return <video src={url} controls className="mx-auto max-h-[70vh] w-full" />;
  if (kind === "audio") return <audio src={url} controls className="w-full" />;
  if (kind === "pdf") return <iframe src={url} title={name} className="h-[70vh] w-full rounded bg-background" />;
  if (kind === "office") return <iframe src={officeViewer(url)} title={name} className="h-[70vh] w-full rounded bg-background" />;
  if (kind === "text") return <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap rounded bg-muted p-3 text-xs">{text ?? "Loading…"}</pre>;
  return <p className="p-6 text-center text-sm text-muted-foreground">No preview for this type of file. Download it to open.</p>;
}

function PreviewDialog({ it, onClose, onDownload }: { it: Row; onClose: () => void; onDownload: () => void }) {
  const { data: url = null } = useQuery({ queryKey: ["drive-url", it.id], staleTime: 50 * 60_000, queryFn: () => signedUrl(it.storage_path!) });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader><DialogTitle className="truncate pr-8">{it.name}</DialogTitle></DialogHeader>
        <FilePreview name={it.name} mime={it.mime} url={url} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>{fmtBytes(it.size)}</span><span>{it.mime ?? "Unknown type"}</span>
          <span>Modified {new Date(it.updated_at).toLocaleString()}</span>
          {it.ownerEmail && <span>Owner {it.ownerEmail}</span>}
          <Button size="sm" className="ml-auto" onClick={onDownload}><Download className="mr-1 h-4 w-4" /> Download</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
