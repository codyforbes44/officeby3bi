import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Download, File as FileIcon, Folder, HardDrive, Lock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilePreview } from "@/components/drive/FilePreview";
import { fmtBytes } from "@/lib/drive-client";
import { openPublicLink } from "@/lib/drive.functions";

export const Route = createFileRoute("/s/$token")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Shared file — 3ʙɪ Drive" },
      { name: "description", content: "A file or folder shared with you through 3ʙɪ Drive." },
      { property: "og:title", content: "Shared with you on 3ʙɪ Drive" },
      { property: "og:description", content: "Open a file or folder shared through 3ʙɪ Drive." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SharedPage,
});

function SharedPage() {
  const { token } = Route.useParams();
  const fetchLink = useServerFn(openPublicLink);
  const [password, setPassword] = useState<string | undefined>();
  const [pwInput, setPwInput] = useState("");
  const [folderId, setFolderId] = useState<string | undefined>();
  const [preview, setPreview] = useState<{ name: string; mime: string | null; view: string | null; download: string | null } | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["public-link", token, password, folderId],
    queryFn: () => fetchLink({ data: { token, password, folderId } }),
    retry: false,
  });

  return (
    <div className="public-electric home-signal min-h-screen bg-background text-foreground">
      <header className="relative flex items-center gap-2 border-b border-primary/20 bg-background/85 px-4 py-3 backdrop-blur-md">
        <HardDrive className="h-5 w-5 text-primary" />
        <Link to="/" className="font-display font-semibold">3ʙɪ Drive</Link>
      </header>
      <main className="relative mx-auto max-w-4xl p-4 sm:p-6">
        {isLoading ? <p className="text-muted-foreground">Opening…</p>
          : !data || data.status === "gone" ? (
            <div className="py-16 text-center"><h1 className="font-display text-xl font-semibold">This link isn't available</h1><p className="mt-2 text-muted-foreground">It may have expired or been turned off by its owner.</p></div>
          ) : data.status === "password" ? (
            <form className="mx-auto max-w-sm space-y-3 py-16 text-center" onSubmit={(e) => { e.preventDefault(); setPassword(pwInput); }}>
              <Lock className="mx-auto h-8 w-8 text-primary" />
              <h1 className="font-display text-xl font-semibold">Password required</h1>
              <Input type="password" autoFocus value={pwInput} onChange={(e) => setPwInput(e.target.value)} aria-label="Password" />
              {data.wrong && <p className="text-sm text-destructive">That password isn't right.</p>}
              <Button type="submit" className="w-full">Open</Button>
            </form>
          ) : data.item.kind === "file" ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold">{data.item.name}</h1>
                {data.item.download && <Button asChild><a href={data.item.download}><Download className="mr-1 h-4 w-4" /> Download</a></Button>}
              </div>
              <FilePreview name={data.item.name} mime={data.item.mime} url={data.item.view} />
              <p className="text-xs text-muted-foreground">{fmtBytes(data.item.size)}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <h1 className="flex flex-wrap items-center gap-1 font-display text-xl font-semibold">
                {data.trail.map((t, i) => (
                  <span key={t.id} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    <button type="button" className="hover:text-primary" onClick={() => setFolderId(i === 0 ? undefined : t.id)}>{t.name}</button>
                  </span>
                ))}
              </h1>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {data.children.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 px-2">
                    <button type="button" className="flex min-h-12 min-w-0 flex-1 items-center gap-3 px-1 text-left"
                      onClick={() => (c.kind === "folder" ? setFolderId(c.id) : setPreview(c))}>
                      {c.kind === "folder" ? <Folder className="h-5 w-5 shrink-0 text-primary" /> : <FileIcon className="h-5 w-5 shrink-0 text-muted-foreground" />}
                      <span className="min-w-0 flex-1 truncate text-sm">{c.name}</span>
                      {c.kind === "file" && <span className="text-xs text-muted-foreground">{fmtBytes(c.size)}</span>}
                    </button>
                    {c.download && <Button size="icon" variant="ghost" asChild><a href={c.download} aria-label={`Download ${c.name}`}><Download className="h-4 w-4" /></a></Button>}
                  </li>
                ))}
                {!data.children.length && <li className="p-6 text-center text-sm text-muted-foreground">This folder is empty.</li>}
              </ul>
              {preview && (
                <div className="space-y-2 rounded-lg border border-border p-3">
                  <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-semibold">{preview.name}</span><Button size="sm" variant="ghost" onClick={() => setPreview(null)}>Close</Button></div>
                  <FilePreview name={preview.name} mime={preview.mime} url={preview.view} />
                </div>
              )}
            </div>
          )}
      </main>
    </div>
  );
}
