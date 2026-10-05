import { useQuery } from "@tanstack/react-query";
import { File as FileIcon, Search } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { fmtBytes } from "@/lib/drive-client";

export type PickedFile = { id: string; name: string; mime: string | null; size: number; storage_path: string };

/** Lets the user pick Drive files (e.g. to attach to an email). */
export function DrivePicker({ onPick, onClose, maxBytes }: { onPick: (f: PickedFile[]) => void; onClose: () => void; maxBytes?: number }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Map<string, PickedFile>>(new Map());
  const { data: files = [] } = useQuery({
    queryKey: ["drive-picker", q],
    queryFn: async () => {
      let query = supabase.from("drive_items").select("id,name,mime,size,storage_path").eq("kind", "file").is("trashed_at", null).order("updated_at", { ascending: false }).limit(100);
      if (q.trim()) query = query.ilike("name", `%${q.trim().replace(/[%_]/g, "")}%`);
      return ((await query).data ?? []) as PickedFile[];
    },
  });
  const total = [...sel.values()].reduce((n, f) => n + f.size, 0);
  const over = maxBytes !== undefined && total > maxBytes;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="secure-electric secure-overlay">
        <DialogHeader><DialogTitle>Attach from Drive</DialogTitle></DialogHeader>
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search your files" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search files" /></div>
        <ul className="max-h-80 divide-y divide-border overflow-y-auto">
          {files.map((f) => (
            <li key={f.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-1 py-1">
                <Checkbox checked={sel.has(f.id)} onCheckedChange={() => setSel((s) => { const n = new Map(s); n.has(f.id) ? n.delete(f.id) : n.set(f.id, f); return n; })} />
                <FileIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
                <span className="text-xs text-muted-foreground">{fmtBytes(f.size)}</span>
              </label>
            </li>
          ))}
          {!files.length && <li className="p-4 text-center text-sm text-muted-foreground">No files found.</li>}
        </ul>
        {over && <p className="text-sm text-destructive">That's too much for one email — attachments can be {fmtBytes(maxBytes!)} in total.</p>}
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={!sel.size || over} onClick={() => onPick([...sel.values()])}>Attach {sel.size || ""}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
