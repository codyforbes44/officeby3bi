import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Archive,
  AtSign,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Inbox,
  Laptop,
  Mail,
  MoreHorizontal,
  Paperclip,
  Reply,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserRoundCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "domain", label: "Your own domain", icon: AtSign },
  { id: "aliases", label: "Aliases", icon: Mail },
  { id: "ai", label: "AI summary", icon: Sparkles },
  { id: "spam", label: "Spam control", icon: Shield },
  { id: "attachments", label: "Attachments", icon: Paperclip },
  { id: "install", label: "Install", icon: Smartphone },
] as const;

type TabId = (typeof tabs)[number]["id"];

function ProductFrame({ title, subtitle, children, compact = false }: { title: string; subtitle: string; children: ReactNode; compact?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-glow)]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-sidebar px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary font-display text-xs font-bold text-primary-foreground">3ʙɪ</span>
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-xs text-muted-foreground">{subtitle}</span></span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-destructive" />
          <span className="h-2 w-2 rounded-full bg-chart-3" />
          <span className="h-2 w-2 rounded-full bg-primary" />
        </div>
      </div>
      <div className={cn("min-h-[27rem] sm:min-h-[25rem]", compact && "min-h-[25rem] sm:min-h-[23rem]")}>{children}</div>
    </div>
  );
}

function SideRail({ active = "Inbox" }: { active?: string }) {
  const items = [{ label: "Inbox", icon: Inbox }, { label: "Sent", icon: Mail }, { label: "Archive", icon: Archive }, { label: "Spam", icon: Shield }, { label: "Trash", icon: Trash2 }];
  return (
    <aside className="hidden w-36 shrink-0 border-r border-border bg-sidebar p-3 sm:block">
      <div className="mb-4 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Compose</div>
      <ul className="space-y-1">
        {items.map((item) => <li key={item.label} className={cn("flex items-center gap-2 rounded-md px-2 py-2 text-xs", active === item.label ? "bg-sidebar-accent font-semibold text-primary" : "text-muted-foreground")}><item.icon className="h-3.5 w-3.5" />{item.label}</li>)}
      </ul>
    </aside>
  );
}

function MailHeader({ title, badge }: { title: string; badge?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border px-3 py-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2"><h3 className="truncate text-sm font-semibold">{title}</h3>{badge && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{badge}</span>}</div>
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
    </div>
  );
}

function DomainView() {
  return (
    <ProductFrame title="Domains & addresses" subtitle="magnoliamaids.pro">
      <div className="grid gap-0 sm:grid-cols-[1fr_1.15fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><p className="truncate font-semibold">magnoliamaids.pro</p><p className="mt-1 text-xs text-muted-foreground">Your domain stays with your provider</p></div>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary"><CheckCircle2 className="h-3 w-3" /> Verified</span>
          </div>
          <div className="mt-5 space-y-2">
            {["hello@magnoliamaids.pro", "book@magnoliamaids.pro", "office@magnoliamaids.pro"].map((address, index) => (
              <div key={address} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border px-3 py-2.5">
                <span className="truncate text-xs font-medium">{address}</span><span className="text-[10px] text-muted-foreground">{index === 0 ? "Default" : "Alias"}</span>
              </div>
            ))}
          </div>
          <Button size="sm" variant="outline" className="mt-3 w-full"><AtSign /> Add address</Button>
        </section>
        <section className="p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">DNS records</p>
          <div className="mt-3 divide-y divide-border border-y border-border">
            {["DKIM · Signed sending", "SPF · Trusted delivery", "MX · Incoming mail"].map((record) => (
              <div key={record} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="truncate text-xs">{record}</span><span className="flex items-center gap-1 text-[10px] font-semibold text-primary"><Check className="h-3 w-3" /> Ready</span></div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">Send and receive as your business. No domain transfer required.</p>
        </section>
      </div>
    </ProductFrame>
  );
}

function AliasesView() {
  return (
    <ProductFrame title="Inbox" subtitle="All business addresses">
      <div className="flex min-h-[27rem] sm:min-h-[25rem]">
        <SideRail />
        <div className="min-w-0 flex-1">
          <MailHeader title="New booking request" badge="via book@" />
          <div className="p-4 sm:p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0"><p className="truncate text-sm font-semibold">Jessica Morgan</p><p className="truncate text-xs text-muted-foreground">jessica@example.com → book@magnoliamaids.pro</p></div>
              <Star className="h-4 w-4 shrink-0 text-primary" />
            </div>
            <p className="mt-5 text-sm leading-6 text-muted-foreground">Hi, I’d like to schedule a deep clean next Thursday. Do you have a morning opening?</p>
            <div className="mt-5 border-l-2 border-primary pl-3">
              <p className="text-[10px] font-semibold uppercase text-primary">Replying from</p>
              <p className="mt-1 text-sm font-semibold">book@magnoliamaids.pro</p>
              <p className="mt-1 text-xs text-muted-foreground">Automatically matched to the address Jessica used.</p>
            </div>
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs font-semibold">History with Jessica</p>
              <div className="mt-2 space-y-2 text-xs text-muted-foreground">
                <p className="flex items-center gap-2"><AtSign className="h-3.5 w-3.5 text-primary" /> 3 messages through book@</p>
                <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Last replied 2 days ago</p>
              </div>
            </div>
            <Button size="sm" className="mt-5"><Reply /> Reply from book@</Button>
          </div>
        </div>
      </div>
    </ProductFrame>
  );
}

function AiView() {
  return (
    <ProductFrame title="Inbox" subtitle="Quarterly supply proposal">
      <div className="flex min-h-[27rem] sm:min-h-[25rem]">
        <SideRail />
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <p className="text-sm font-semibold">A proposal worth a closer look</p>
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">The supplier can hold current pricing through June and deliver every Tuesday, provided the agreement is confirmed this week.</p>
          <section className="mt-4 border-y border-primary/30 bg-primary/5 py-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles className="h-4 w-4" /> AI summary</div>
            <ul className="mt-3 space-y-2 text-xs leading-5">
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Current pricing is held through June.</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Tuesday delivery is available.</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> They need confirmation by Friday.</li>
            </ul>
          </section>
          <section className="mt-4">
            <p className="text-xs font-semibold">Suggested reply</p>
            <p className="mt-2 rounded-md border border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">Thanks, Morgan. Tuesday delivery works for us. Please send the final agreement and I’ll review it before Friday.</p>
            <div className="mt-3 flex flex-wrap gap-2"><Button size="sm"><Reply /> Use this reply</Button><Button size="sm" variant="outline"><Sparkles /> Try another</Button></div>
          </section>
          <p className="mt-4 text-[10px] text-muted-foreground">AI runs only when you ask. Nothing is analyzed in the background.</p>
        </div>
      </div>
    </ProductFrame>
  );
}

function SpamView() {
  return (
    <ProductFrame title="Spam control" subtitle="You decide who reaches you">
      <div className="flex min-h-[27rem] sm:min-h-[25rem]">
        <SideRail active="Spam" />
        <div className="min-w-0 flex-1">
          <MailHeader title="Spam" badge="12 blocked" />
          <div className="divide-y divide-border">
            {[
              { from: "Daily Growth", subject: "Your marketing report", action: "Unsubscribe", icon: X },
              { from: "Unknown sender", subject: "Urgent invoice attached", action: "Blocked", icon: Shield },
              { from: "Neighborhood News", subject: "This week near you", action: "Trust sender", icon: UserRoundCheck },
            ].map((row) => (
              <div key={row.from} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-4 sm:px-4">
                <div className="min-w-0"><p className="truncate text-xs font-semibold">{row.from}</p><p className="mt-1 truncate text-xs text-muted-foreground">{row.subject}</p></div>
                <Button size="sm" variant="ghost" className="shrink-0 px-2 text-[10px]"><row.icon />{row.action}</Button>
              </div>
            ))}
          </div>
          <div className="m-4 border-t border-border pt-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0"><p className="text-xs font-semibold">Automatic protection</p><p className="mt-1 text-xs text-muted-foreground">Suspicious mail skips your inbox and alerts.</p></div>
              <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold text-primary"><ShieldCheck className="h-4 w-4" /> On</span>
            </div>
          </div>
        </div>
      </div>
    </ProductFrame>
  );
}

function AttachmentsView() {
  return (
    <ProductFrame title="Project handoff" subtitle="Files stay connected to your work">
      <div className="grid min-h-[27rem] sm:min-h-[25rem] sm:grid-cols-[1.1fr_0.9fr]">
        <section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5">
          <p className="text-sm font-semibold">Final files for Monday</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">Everything is approved. The proposal and before-and-after photos are attached.</p>
          <div className="mt-5 space-y-2">
            {[
              { name: "Service proposal.pdf", size: "1.8 MB", icon: FileText },
              { name: "Before-after.zip", size: "8.1 MB", icon: Paperclip },
            ].map((file) => (
              <div key={file.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border p-3">
                <file.icon className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0"><span className="block truncate text-xs font-semibold">{file.name}</span><span className="text-[10px] text-muted-foreground">{file.size}</span></span><MoreHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2"><Button size="sm"><Upload /> Save to Drive</Button><Button size="sm" variant="outline"><Download /> Download</Button></div>
        </section>
        <section className="bg-sidebar p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">New message</p>
          <div className="mt-3 space-y-2 border-y border-border py-3 text-xs"><p><span className="text-muted-foreground">To:</span> client@example.com</p><p><span className="text-muted-foreground">Subject:</span> Updated estimate</p></div>
          <div className="mt-4 rounded-md border border-dashed border-primary/40 bg-primary/5 p-4 text-center">
            <Paperclip className="mx-auto h-6 w-6 text-primary" /><p className="mt-2 text-xs font-semibold">Attach from 3ʙɪ Drive</p><p className="mt-1 text-[10px] text-muted-foreground">Or upload from this device</p>
          </div>
          <Button size="sm" className="mt-4 w-full">Send with attachment</Button>
        </section>
      </div>
    </ProductFrame>
  );
}

function InstallView() {
  return (
    <ProductFrame title="Install 3ʙɪ" subtitle="Your inbox, one tap away" compact>
      <div className="grid items-center gap-5 p-4 sm:grid-cols-[0.8fr_1.2fr] sm:p-6">
        <div className="mx-auto w-40 rounded-[1.5rem] border border-border bg-sidebar p-2 shadow-[var(--shadow-glow)]">
          <div className="rounded-[1rem] bg-card px-3 pb-4 pt-3">
            <div className="mx-auto h-1 w-10 rounded-full bg-muted" />
            <div className="mt-5 flex items-center justify-between"><span className="text-xs font-bold text-primary">3ʙɪ</span><span className="relative"><Bell className="h-4 w-4" /><span className="absolute -right-1.5 -top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground">3</span></span></div>
            <p className="mt-6 text-sm font-semibold">Good morning</p>
            <div className="mt-3 space-y-2">{["New booking request", "Invoice approved", "Schedule confirmed"].map((x) => <div key={x} className="rounded-md border border-border p-2 text-[9px]"><span className="block font-semibold">{x}</span><span className="text-muted-foreground">just now</span></div>)}</div>
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary font-display text-sm font-bold text-primary-foreground">3ʙɪ</span><span className="min-w-0"><span className="block font-semibold">3ʙɪ Mail</span><span className="block text-xs text-muted-foreground">Phone, tablet and computer</span></span></div>
          <ul className="mt-5 space-y-3 text-xs">
            <li className="flex gap-3"><Smartphone className="h-4 w-4 shrink-0 text-primary" /><span><strong className="block">Home screen ready</strong><span className="text-muted-foreground">Opens full-screen like an app.</span></span></li>
            <li className="flex gap-3"><Laptop className="h-4 w-4 shrink-0 text-primary" /><span><strong className="block">Works everywhere</strong><span className="text-muted-foreground">Install on iPhone, Android, Mac or Windows.</span></span></li>
            <li className="flex gap-3"><Bell className="h-4 w-4 shrink-0 text-primary" /><span><strong className="block">Never miss new mail</strong><span className="text-muted-foreground">Optional alerts and an unread badge.</span></span></li>
          </ul>
          <Button className="mt-5 w-full sm:w-auto"><Download /> Install 3ʙɪ</Button>
        </div>
      </div>
    </ProductFrame>
  );
}

const views: Record<TabId, () => ReactNode> = {
  domain: DomainView,
  aliases: AliasesView,
  ai: AiView,
  spam: SpamView,
  attachments: AttachmentsView,
  install: InstallView,
};

export function MailShowcase() {
  const [active, setActive] = useState<TabId>("domain");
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
      <div role="tablist" aria-label="Explore 3ʙɪ Mail capabilities" className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          return (
            <Button
              key={tab.id}
              ref={(node) => { tabRefs.current[index] = node; }}
              role="tab"
              id={`mail-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`mail-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              variant={selected ? "default" : "outline"}
              className="h-12 shrink-0 snap-start px-4 sm:w-full sm:px-2"
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => selectFromKeyboard(event, index)}
            >
              <tab.icon className="h-4 w-4" />{tab.label}
            </Button>
          );
        })}
      </div>
      <div role="tabpanel" id={`mail-panel-${active}`} aria-labelledby={`mail-tab-${active}`} className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
        <ActiveView />
      </div>
    </div>
  );
}