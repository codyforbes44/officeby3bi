import { createFileRoute } from "@tanstack/react-router";
import { Eye, FolderTree, KeyRound, Link2, Paperclip, Trash2, UploadCloud, Users, Video } from "lucide-react";
import { DriveShowcase } from "@/components/landing/DriveShowcase";
import { ProductPage, productHead } from "@/components/landing/ProductPage";
import showcase from "@/assets/drive-showcase.jpg";

export const Route = createFileRoute("/products/drive")({
  staticData: { sitemap: true },
  head: () => productHead("3ʙɪ Drive — Private file storage and sharing", "Store, preview and share photos, videos, PDFs and Office files. Private by default, with shared access and password-protected links.", "og-drive.jpg"),
  component: () => (
    <ProductPage
      id="drive"
      headline={<>Your files, <span className="text-primary">privately shared</span>.</>}
      lead="Keep contracts, photos and videos in one place. Preview anything without downloading, and share with a collaborator or a protected link."
      note="Live now at drive.3bi.io — anyone can open a shared link, no account needed."
      showcase={{ src: showcase, alt: "3ʙɪ Drive: a phone file list, a PDF preview on a computer, and a share sheet with password and expiry options", width: 1264, height: 848, labels: ["Previews", "Share links", "Passwords & expiry", "Shared access", "Big uploads", "Works with Mail"] }}
      showcaseContent={<div className="mt-6"><DriveShowcase /></div>}
      features={[
        { icon: Eye, t: "Instant previews", d: "Photos, video, PDFs, text and Office documents open right in the browser." },
        { icon: Link2, t: "Share by link", d: "Send a link anyone can open — no account needed on their side." },
        { icon: KeyRound, t: "Passwords & expiry", d: "Lock a link with a password, set it to expire, or turn off downloads." },
        { icon: Users, t: "Share with collaborators", d: "Give 3ʙɪ users view or edit access to a file or a whole folder." },
        { icon: UploadCloud, t: "Big uploads", d: "Up to 5 GB per file, and uploads pick up where they left off on weak signal." },
        { icon: Paperclip, t: "Works with Mail", d: "Attach Drive files to emails and save attachments in one tap." },
        { icon: Video, t: "Meeting recordings", d: "Meets recordings land in your Drive automatically." },
        { icon: FolderTree, t: "Stay organized", d: "Folders, stars, search and ZIP downloads of whole folders." },
        { icon: Trash2, t: "30-day trash", d: "Deleted something by mistake? Restore it for 30 days." },
      ]}
      steps={{ title: "How it works", steps: [
        { t: "Upload from anywhere", d: "Phone, tablet or computer — drag in files or whole folders." },
        { t: "Preview instantly", d: "Open photos, videos and documents without downloading." },
        { t: "Share safely", d: "Invite a collaborator or send a protected link." },
      ] }}
      faq={[
        { q: "Who can see my files?", a: "Only you, until you share. Files stay private by default." },
        { q: "Do people need an account to open a link?", a: "No. Anyone with the link can open it — add a password or expiry date if you want more control." },
        { q: "Which files can I preview?", a: "Photos, videos, PDFs, text files and Office documents like Word, Excel and PowerPoint." },
        { q: "How big can files be?", a: "Up to 5 GB per file. If your connection drops, the upload picks up where it stopped." },
        { q: "I deleted something by mistake. Can I get it back?", a: "Yes. Deleted files stay in Trash for 30 days, and you can restore them in one tap." },
      ]}
    />
  ),
});
