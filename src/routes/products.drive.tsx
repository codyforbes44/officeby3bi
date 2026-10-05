import { createFileRoute } from "@tanstack/react-router";
import { Eye, FolderTree, Link2, Lock, Paperclip, UploadCloud } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";

export const Route = createFileRoute("/products/drive")({
  head: () => productHead("3ʙɪ Drive — Private file storage and sharing", "Store, preview and share photos, videos, PDFs and Office files with teammates or password-protected links.", "og-drive.jpg"),
  component: () => (
    <ProductPage
      id="drive"
      headline={<>All your files, <span className="text-primary">private</span> by default.</>}
      lead="Folders, instant previews and simple sharing — for contracts, photos, videos and everything in between."
      features={[
        { icon: Eye, t: "Instant previews", d: "Photos, video, PDFs, text and Office documents open right in the browser." },
        { icon: Link2, t: "Share by link", d: "Public links with optional password, expiry and download control." },
        { icon: Lock, t: "Share with your team", d: "Give 3ʙɪ users view or edit access to a file or whole folder." },
        { icon: UploadCloud, t: "Large uploads", d: "Resumable uploads up to 5 GB per file, even on shaky mobile data." },
        { icon: Paperclip, t: "Works with Mail", d: "Attach Drive files to emails and save attachments in one tap." },
        { icon: FolderTree, t: "Stay organized", d: "Folders, stars, search, ZIP downloads and a 30-day trash." },
      ]}
    />
  ),
});
