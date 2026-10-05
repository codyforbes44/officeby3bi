import { useQuery } from "@tanstack/react-query";
import { officeViewer, previewKind } from "@/lib/drive-client";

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

