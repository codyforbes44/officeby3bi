import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Download,
  Eye,
  FileImage,
  FileText,
  Folder,
  HardDrive,
  KeyRound,
  Link2,
  LockKeyhole,
  Mail,
  Paperclip,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const tabs = [
  { id: "previews", label: "Previews", icon: Eye },
  { id: "links", label: "Share links", icon: Link2 },
  { id: "protection", label: "Passwords & expiry", icon: KeyRound },
  { id: "team", label: "Shared access", icon: Users },
  { id: "uploads", label: "Big uploads", icon: UploadCloud },
  { id: "mail", label: "Works with Mail", icon: Paperclip },
] as const;

type TabId = (typeof tabs)[number]["id"];

function Frame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-glow)]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-sidebar px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary font-display text-xs font-bold text-primary-foreground">3ʙɪ</span>
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-xs text-muted-foreground">{subtitle}</span></span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden><span className="h-2 w-2 rounded-full bg-destructive" /><span className="h-2 w-2 rounded-full bg-chart-3" /><span className="h-2 w-2 rounded-full bg-primary" /></div>
      </div>
      <div className="min-h-[29rem] sm:min-h-[25rem]">{children}</div>
    </div>
  );
}

const files = [
  { name: "Welcome packet.pdf", meta: "8 pages · 2.4 MB", icon: FileText },
  { name: "Before and after.jpg", meta: "4032 × 3024 · 3.8 MB", icon: FileImage },
  { name: "Walkthrough.mp4", meta: "2:18 · 84 MB", icon: Video },
];

function PreviewsView() {
  return (
    <Frame title="File preview" subtitle="Open your work without downloading it">
      <div className="grid min-h-[29rem] sm:min-h-[25rem] sm:grid-cols-[0.82fr_1.18fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r">
          <div className="flex items-center gap-2 text-xs font-semibold"><ChevronLeft className="h-4 w-4 text-primary" /> Client files</div>
          <div className="mt-4 divide-y divide-border border-y border-border">
            {files.map((file, index) => <div key={file.name} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-2 py-3 ${index === 0 ? "bg-primary/5" : ""}`}><span className={`grid h-9 w-9 place-items-center rounded-md ${index === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}><file.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{file.name}</span><span className="block truncate text-[10px] text-muted-foreground">{file.meta}</span></span></div>)}
          </div>
          <p className="mt-4 text-[10px] leading-4 text-muted-foreground">Also previews Word, Excel, PowerPoint and plain text files.</p>
        </section>
        <section className="bg-sidebar p-4 sm:p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><span className="truncate text-xs font-semibold">Welcome packet.pdf</span><Button size="icon" variant="ghost" aria-label="Download previewed file"><Download className="h-4 w-4" /></Button></div>
          <div className="mt-3 aspect-[4/3] overflow-hidden rounded-md border border-border bg-card p-5 shadow-sm">
            <p className="text-[9px] font-semibold uppercase text-primary">Magnolia Maids</p><p className="mt-4 text-xl font-semibold">Welcome home.</p><p className="mt-2 max-w-52 text-[10px] leading-4 text-muted-foreground">Your cleaning plan, arrival details and everything to expect on your first visit.</p><div className="mt-6 h-px bg-border" /><div className="mt-4 grid grid-cols-2 gap-3"><span className="h-12 rounded-sm bg-muted" /><span className="h-12 rounded-sm bg-primary/10" /></div>
          </div>
          <p className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground"><Eye className="h-3.5 w-3.5 text-primary" /> Page 1 of 8 · opened securely in Drive</p>
        </section>
      </div>
    </Frame>
  );
}

function LinksView() {
  return (
    <Frame title="Share by link" subtitle="Anyone with the link can open it">
      <div className="grid min-h-[29rem] sm:min-h-[25rem] sm:grid-cols-[1fr_0.9fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-md bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">Service agreement.pdf</span><span className="text-[10px] text-muted-foreground">1.8 MB · Private</span></span></div>
          <div className="mt-5 rounded-md border border-primary/40 bg-primary/5 p-4"><p className="flex items-center gap-2 text-xs font-semibold"><Link2 className="h-4 w-4 text-primary" /> Public link</p><div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-card p-2"><span className="truncate text-[10px] text-muted-foreground">drive.3bi.io/s/magnolia-agreement</span><Button size="icon" variant="ghost" aria-label="Copy share link"><Copy className="h-4 w-4" /></Button></div><p className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Link copied and ready to send</p></div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs"><span>Allow downloads</span><span className="rounded-full bg-primary px-2 py-1 text-[10px] font-semibold text-primary-foreground">On</span></div>
        </section>
        <section className="bg-sidebar p-4 sm:p-6">
          <p className="text-[10px] font-semibold uppercase text-muted-foreground">What your customer sees</p><div className="mt-3 rounded-md border border-border bg-card p-5 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-md bg-primary/10 text-primary"><FileText className="h-6 w-6" /></span><p className="mt-3 text-sm font-semibold">Service agreement.pdf</p><p className="mt-1 text-[10px] text-muted-foreground">Shared by Magnolia Maids</p><Button size="sm" className="mt-5 w-full"><Eye /> Open preview</Button><Button size="sm" variant="outline" className="mt-2 w-full"><Download /> Download</Button></div><p className="mt-3 text-center text-[10px] text-muted-foreground">No account or app required.</p>
        </section>
      </div>
    </Frame>
  );
}

function ProtectionView() {
  return (
    <Frame title="Protected sharing" subtitle="You decide who gets in and for how long">
      <div className="grid min-h-[29rem] sm:min-h-[25rem] sm:grid-cols-[1fr_0.9fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6">
          <h3 className="text-sm font-semibold">Link settings</h3><p className="mt-1 text-xs text-muted-foreground">Before-after gallery</p>
          <div className="mt-5 divide-y divide-border border-y border-border">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-4"><KeyRound className="h-4 w-4 text-primary" /><span className="min-w-0"><span className="block text-xs font-semibold">Require password</span><span className="block truncate text-[10px] text-muted-foreground">••••••••••••</span></span><span className="rounded-full bg-primary px-2 py-1 text-[10px] font-semibold text-primary-foreground">On</span></div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-4"><CalendarClock className="h-4 w-4 text-primary" /><span className="min-w-0"><span className="block text-xs font-semibold">Link expires</span><span className="block truncate text-[10px] text-muted-foreground">October 31 at 11:59 PM</span></span><Check className="h-4 w-4 text-primary" /></div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-4"><Download className="h-4 w-4 text-muted-foreground" /><span className="min-w-0"><span className="block text-xs font-semibold">Allow downloads</span><span className="block text-[10px] text-muted-foreground">View-only access</span></span><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-semibold text-muted-foreground">Off</span></div>
          </div>
        </section>
        <section className="grid place-items-center bg-sidebar p-4 sm:p-6"><div className="w-full max-w-64 rounded-md border border-border bg-card p-5 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-primary"><LockKeyhole className="h-5 w-5" /></span><p className="mt-3 text-sm font-semibold">This link is protected</p><p className="mt-1 text-[10px] text-muted-foreground">Enter the password shared with you.</p><div className="mt-4 rounded-md border border-border px-3 py-2 text-left text-xs text-muted-foreground">••••••••••</div><Button size="sm" className="mt-3 w-full">Unlock file</Button><p className="mt-3 text-[10px] text-muted-foreground">Expires October 31</p></div></section>
      </div>
    </Frame>
  );
}

function TeamView() {
  const people = [
    { initials: "3BI", name: "3BI Support", email: "support@3bi.io", role: "Owner" },
    { initials: "JS", name: "Jessica Smith", email: "jessica@magnoliamaids.pro", role: "Editor" },
    { initials: "ML", name: "Marcus Lee", email: "marcus@example.com", role: "Viewer" },
  ];
  return (
    <Frame title="Shared access" subtitle="Share a file or the whole folder">
      <div className="grid min-h-[29rem] sm:min-h-[25rem] sm:grid-cols-[0.78fr_1.22fr]">
        <section className="border-b border-border bg-sidebar p-4 sm:border-b-0 sm:border-r sm:p-6"><span className="grid h-12 w-12 place-items-center rounded-md bg-primary text-primary-foreground"><Folder className="h-6 w-6" /></span><h3 className="mt-4 text-lg font-semibold">Client projects</h3><p className="mt-1 text-xs text-muted-foreground">18 files · shared with 3 people</p><div className="mt-5 flex -space-x-2">{people.map((person) => <span key={person.email} className="grid h-8 w-8 place-items-center rounded-full border-2 border-sidebar bg-primary/20 text-[9px] font-bold text-primary">{person.initials}</span>)}</div><p className="mt-4 flex items-start gap-2 text-[10px] leading-4 text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> Access follows every file and folder inside this shared folder.</p></section>
        <section className="p-4 sm:p-6"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div><h3 className="text-sm font-semibold">People with access</h3><p className="text-[10px] text-muted-foreground">3ʙɪ accounts only</p></div><Button size="sm">Add person</Button></div><div className="mt-4 divide-y divide-border border-y border-border">{people.map((person, index) => <div key={person.email} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-semibold">{person.initials}</span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{person.name}</span><span className="block truncate text-[10px] text-muted-foreground">{person.email}</span></span><Button size="sm" variant={index === 0 ? "ghost" : "outline"} className="h-8 px-2 text-[10px]">{person.role}</Button></div>)}</div><p className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground"><UserRound className="h-3.5 w-3.5 text-primary" /> Editors can upload, rename and organize files.</p></section>
      </div>
    </Frame>
  );
}

function UploadsView() {
  const uploads = [
    { name: "Walkthrough-final.mp4", size: "2.8 GB of 3.6 GB", progress: "w-4/5", state: "Uploading", icon: Video },
    { name: "Site-photos.zip", size: "1.2 GB of 1.2 GB", progress: "w-full", state: "Complete", icon: Folder },
    { name: "Archive-2025.zip", size: "640 MB of 2.1 GB", progress: "w-1/3", state: "Paused", icon: Folder },
  ];
  return (
    <Frame title="Uploads" subtitle="Large files that keep going on weak signal">
      <div className="p-4 sm:p-6"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div><h3 className="text-sm font-semibold">3 files</h3><p className="text-[10px] text-muted-foreground">Up to 5 GB per file</p></div><Button size="sm"><UploadCloud /> Add files</Button></div><div className="mt-5 space-y-3">{uploads.map((upload) => <div key={upload.name} className="rounded-md border border-border p-3 sm:p-4"><div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary"><upload.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{upload.name}</span><span className="block truncate text-[10px] text-muted-foreground">{upload.size}</span></span><span className={`flex items-center gap-1 text-[10px] font-semibold ${upload.state === "Complete" ? "text-primary" : "text-muted-foreground"}`}>{upload.state === "Complete" ? <CheckCircle2 className="h-3.5 w-3.5" /> : upload.state === "Paused" ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}{upload.state}</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><span className={`block h-full rounded-full bg-primary ${upload.progress}`} /></div></div>)}</div><div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-md bg-primary/5 p-3"><RefreshCw className="h-4 w-4 text-primary" /><span><span className="block text-xs font-semibold">Connection restored</span><span className="mt-1 block text-[10px] leading-4 text-muted-foreground">Walkthrough-final.mp4 resumed from 2.8 GB—not from the beginning.</span></span></div></div>
    </Frame>
  );
}

function MailView() {
  return (
    <Frame title="Drive + Mail" subtitle="Files move between your inbox and Drive">
      <div className="grid min-h-[29rem] sm:min-h-[25rem] sm:grid-cols-2">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5"><p className="flex items-center gap-2 text-xs font-semibold"><Mail className="h-4 w-4 text-primary" /> New message</p><div className="mt-4 space-y-2 border-y border-border py-3 text-[10px]"><p className="grid grid-cols-[3rem_minmax(0,1fr)]"><span className="text-muted-foreground">To</span><span className="truncate">jessica@example.com</span></p><p className="grid grid-cols-[3rem_minmax(0,1fr)]"><span className="text-muted-foreground">Subject</span><span className="truncate">Your service agreement</span></p></div><p className="mt-4 text-xs text-muted-foreground">Hi Jessica, here is the agreement we discussed.</p><div className="mt-4 flex items-center gap-3 rounded-md border border-primary/40 bg-primary/5 p-3"><FileText className="h-5 w-5 text-primary" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">Service agreement.pdf</span><span className="text-[10px] text-muted-foreground">From 3ʙɪ Drive · 1.8 MB</span></span><Check className="h-4 w-4 text-primary" /></div><Button size="sm" variant="outline" className="mt-3 w-full"><HardDrive /> Attach from Drive</Button></section>
        <section className="bg-sidebar p-4 sm:p-5"><p className="flex items-center gap-2 text-xs font-semibold"><Paperclip className="h-4 w-4 text-primary" /> Received attachment</p><div className="mt-4 rounded-md border border-border bg-card p-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary"><FileImage className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">Signed agreement.jpg</span><span className="text-[10px] text-muted-foreground">From Jessica · 3.2 MB</span></span></div><div className="mt-4 grid grid-cols-2 gap-2"><Button size="sm" variant="outline"><Eye /> Preview</Button><Button size="sm"><HardDrive /> Save</Button></div></div><div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3"><p className="flex items-center gap-2 text-xs font-semibold text-primary"><CheckCircle2 className="h-4 w-4" /> Saved to Drive</p><p className="mt-1 truncate text-[10px] text-muted-foreground">Client projects / Signed agreement.jpg</p></div><p className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground"><Paperclip className="h-3.5 w-3.5 text-primary" /> No downloading and re-uploading.</p></section>
      </div>
    </Frame>
  );
}

const views: Record<TabId, () => ReactNode> = { previews: PreviewsView, links: LinksView, protection: ProtectionView, team: TeamView, uploads: UploadsView, mail: MailView };

export function DriveShowcase() {
  const [active, setActive] = useState<TabId>("previews");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const ActiveView = views[active];
  const selectFromKeyboard = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const nextTab = tabs[next];
    if (!nextTab) return;
    setActive(nextTab.id);
    tabRefs.current[next]?.focus();
  };
  return (
    <div className="product-demo">
      <div role="tablist" aria-label="Explore 3ʙɪ Drive capabilities" className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          return <Button key={tab.id} ref={(node) => { tabRefs.current[index] = node; }} role="tab" id={`drive-tab-${tab.id}`} aria-selected={selected} aria-controls={`drive-panel-${tab.id}`} tabIndex={selected ? 0 : -1} variant={selected ? "default" : "outline"} className="h-12 shrink-0 snap-start px-4 sm:w-full sm:px-2" onClick={() => setActive(tab.id)} onKeyDown={(event) => selectFromKeyboard(event, index)}><tab.icon className="h-4 w-4" />{tab.label}</Button>;
        })}
      </div>
      <div role="tabpanel" id={`drive-panel-${active}`} aria-labelledby={`drive-tab-${active}`} className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"><ActiveView /></div>
    </div>
  );
}