import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Copy,
  Globe,
  HardDrive,
  Inbox,
  KeyRound,
  LockKeyhole,
  Mail,
  MapPin,
  MessageSquareText,
  Navigation,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Video,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const tabs = [
  { id: "tools", label: "Everyday tools", icon: Globe },
  { id: "together", label: "Apps together", icon: RefreshCw },
  { id: "ai", label: "AI tools", icon: Bot },
  { id: "muse", label: "Meta Muse", icon: Sparkles },
  { id: "standards", label: "Email standards", icon: ShieldCheck },
  { id: "request", label: "Request one", icon: Webhook },
] as const;

type TabId = (typeof tabs)[number]["id"];

function Frame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-glow)]"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-sidebar px-3 py-3 sm:px-4"><div className="flex min-w-0 items-center gap-2.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary font-display text-xs font-bold text-primary-foreground">3ʙɪ</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-xs text-muted-foreground">{subtitle}</span></span></div><span className="flex items-center gap-1 text-[10px] text-primary"><CheckCircle2 className="h-3.5 w-3.5" /> Ready</span></div><div className="min-h-[30rem] sm:min-h-[25rem]">{children}</div></div>;
}

const connections = [
  { icon: Globe, name: "magnoliamaids.pro", detail: "Domain records connected", status: "Connected" },
  { icon: Inbox, name: "Gmail", detail: "Read and organize mail", status: "Connected" },
  { icon: CalendarDays, name: "Calendar apps", detail: "Google, Apple & Outlook invites", status: "Ready" },
  { icon: Navigation, name: "Mapbox", detail: "Search and live-traffic directions", status: "Connected" },
  { icon: Smartphone, name: "Installed app", detail: "Phone and desktop notifications", status: "Ready" },
];

function ToolsView() {
  return <Frame title="Everyday tools" subtitle="Keep what your business already uses"><div className="grid sm:grid-cols-[1.1fr_0.9fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Your connections</p><div className="mt-3 divide-y divide-border border-y border-border">{connections.map((item) => <div key={item.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary"><item.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{item.name}</span><span className="block truncate text-[10px] text-muted-foreground">{item.detail}</span></span><span className="flex items-center gap-1 text-[9px] font-semibold text-primary"><Check className="h-3 w-3" />{item.status}</span></div>)}</div></section><aside className="bg-sidebar p-4 sm:p-6"><span className="grid h-11 w-11 place-items-center rounded-md bg-primary text-primary-foreground"><Cloud className="h-5 w-5" /></span><h3 className="mt-4 text-lg font-semibold">No rip-and-replace</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Your domain stays with your provider. Your existing Google or Outlook mail can stay in place. 3ʙɪ connects around the tools you choose.</p><div className="mt-5 rounded-md border border-primary/30 bg-primary/5 p-3"><p className="text-xs font-semibold">One account, every device</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">Install 3ʙɪ on iPhone, Android, Mac, or Windows.</p></div></aside></div></Frame>;
}

const flow = [
  { icon: CalendarDays, name: "Calendar", detail: "Customer books an on-site visit" },
  { icon: Video, name: "Meets", detail: "A video link is added automatically" },
  { icon: HardDrive, name: "Drive", detail: "The recording saves to its folder" },
  { icon: MapPin, name: "Maps", detail: "In-person guests get directions" },
  { icon: Mail, name: "Mail", detail: "Confirmation and notes arrive by email" },
];

function TogetherView() {
  return <Frame title="One connected workflow" subtitle="Five apps hand work to each other"><div className="p-4 sm:p-6"><div className="grid gap-2 sm:grid-cols-5">{flow.map((item, index) => <div key={item.name} className="relative rounded-md border border-border bg-sidebar p-3 sm:min-h-40"><span className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary"><item.icon className="h-4 w-4" /></span><p className="mt-3 text-xs font-semibold">{item.name}</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{item.detail}</p>{index < flow.length - 1 && <ArrowRight className="absolute -bottom-3 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full bg-primary p-1 text-primary-foreground sm:-right-3 sm:bottom-auto sm:left-auto sm:top-1/2 sm:-translate-y-1/2 sm:translate-x-0" />}</div>)}</div><div className="mt-6 grid gap-3 sm:grid-cols-3"><p className="rounded-md border border-primary/30 bg-primary/5 p-3 text-xs"><strong className="block text-primary">One account</strong><span className="text-muted-foreground">Move between apps without starting over.</span></p><p className="rounded-md border border-border p-3 text-xs"><strong className="block">Your own address</strong><span className="text-muted-foreground">Invites and notices come from your business.</span></p><p className="rounded-md border border-border p-3 text-xs"><strong className="block">Less copying</strong><span className="text-muted-foreground">Links and files appear where they belong.</span></p></div></div></Frame>;
}

function AiView() {
  const permissions: Array<{ icon: LucideIcon; label: string }> = [{ icon: Mail, label: "Read mail" }, { icon: Send, label: "Send and reply" }, { icon: RefreshCw, label: "Organize folders" }];
  return <Frame title="Personal AI access" subtitle="Mail tools with permissions you control"><div className="grid sm:grid-cols-[0.95fr_1.05fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Access key</p><div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-primary/30 bg-primary/5 p-3"><KeyRound className="h-5 w-5 text-primary" /><span className="min-w-0"><span className="block truncate text-xs font-semibold">Mail assistant</span><span className="block truncate font-mono text-[9px] text-muted-foreground">3bi_••••••••8K2P</span></span><Button size="icon" variant="ghost" aria-label="Copy access key"><Copy /></Button></div><p className="mt-5 text-[10px] font-semibold uppercase text-muted-foreground">Allowed actions</p><div className="mt-2 space-y-2">{permissions.map(({ icon: Icon, label }) => <div key={label} className="flex items-center gap-3 rounded-md border border-border p-3"><Icon className="h-4 w-4 text-primary" /><span className="flex-1 text-xs">{label}</span><Check className="h-4 w-4 text-primary" /></div>)}</div><Button size="sm" variant="outline" className="mt-4 w-full text-destructive"><Trash2 /> Revoke key</Button></section><aside className="bg-sidebar p-4 sm:p-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-md bg-primary text-primary-foreground"><Bot className="h-5 w-5" /></span><span><span className="block text-sm font-semibold">AI assistant</span><span className="block text-[10px] text-primary">Connected</span></span></div><div className="mt-5 space-y-3"><div className="ml-8 rounded-md bg-muted p-3 text-xs">Find unread customer messages from this week.</div><div className="mr-8 rounded-md border border-primary/30 bg-card p-3 text-xs"><p>I found 7 unread customer messages.</p><p className="mt-2 text-[10px] text-muted-foreground">Uses: list_emails · Mail only</p></div></div><p className="mt-5 flex gap-2 text-[10px] leading-4 text-muted-foreground"><LockKeyhole className="h-4 w-4 shrink-0 text-primary" /> Keys only see the account that created them. Revoke access at any time.</p></aside></div></Frame>;
}

function MuseView() {
  const changes = ["Move 12 newsletters to Reading", "Label 5 receipts as Finance", "Keep 3 customer replies in Inbox"];
  return <Frame title="Choose your AI engine" subtitle="Review every change before it happens"><div className="grid sm:grid-cols-[0.82fr_1.18fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6"><p className="text-[10px] font-semibold uppercase text-muted-foreground">AI engine</p><div className="mt-3 rounded-md border border-primary bg-primary/5 p-3"><div className="flex items-center gap-3"><Sparkles className="h-4 w-4 text-primary" /><span className="flex-1 text-xs font-semibold">3ʙɪ AI</span><span className="text-[9px] text-primary">Default</span></div></div><div className="mt-2 rounded-md border border-border p-3"><div className="flex items-center gap-3"><Bot className="h-4 w-4" /><span className="flex-1 text-xs font-semibold">Meta Muse</span><Button size="sm" variant="outline">Choose</Button></div></div><p className="mt-4 text-[10px] leading-4 text-muted-foreground">3ʙɪ never switches engines silently. Every answer names the engine that created it.</p></section><section className="p-4 sm:p-6"><div className="flex items-center justify-between gap-3"><span><span className="block text-sm font-semibold">Mailbox plan</span><span className="block text-[10px] text-muted-foreground">Prepared by Meta Muse</span></span><span className="rounded-full bg-primary/10 px-2 py-1 text-[9px] font-semibold text-primary">Review</span></div><div className="mt-4 space-y-2">{changes.map((change) => <label key={change} className="flex items-center gap-3 rounded-md border border-border p-3"><span className="grid h-5 w-5 place-items-center rounded border border-primary bg-primary text-primary-foreground"><Check className="h-3 w-3" /></span><span className="text-xs">{change}</span></label>)}</div><div className="mt-4 grid grid-cols-2 gap-2"><Button size="sm" variant="outline">Cancel</Button><Button size="sm">Apply selected</Button></div><p className="mt-3 text-center text-[10px] text-muted-foreground">Nothing changes until you approve it.</p></section></div></Frame>;
}

const standards = [
  { name: "SPF", detail: "Approved sending servers", icon: ShieldCheck },
  { name: "DKIM", detail: "Signed by your domain", icon: KeyRound },
  { name: "One-click unsubscribe", detail: "Built into supported newsletters", icon: Bell },
  { name: "Threaded replies", detail: "Works in major mail apps", icon: MessageSquareText },
  { name: "Calendar invites", detail: ".ics included with bookings", icon: CalendarDays },
];

function StandardsView() {
  return <Frame title="Email delivery health" subtitle="The standards big inboxes expect"><div className="grid sm:grid-cols-[1.12fr_0.88fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-5"><div className="divide-y divide-border border-y border-border">{standards.map((item) => <div key={item.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary"><item.icon className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold">{item.name}</span><span className="block truncate text-[10px] text-muted-foreground">{item.detail}</span></span><span className="flex items-center gap-1 text-[9px] text-primary"><CheckCircle2 className="h-3.5 w-3.5" /> Ready</span></div>)}</div></section><aside className="bg-sidebar p-4 sm:p-6"><div className="rounded-md border border-primary/30 bg-primary/5 p-4 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground"><ShieldCheck className="h-6 w-6" /></span><p className="mt-3 font-display text-2xl font-bold text-primary">5 of 5</p><p className="text-xs font-semibold">Checks ready</p></div><p className="mt-5 text-xs leading-5 text-muted-foreground">3ʙɪ checks your domain records and handles the technical details customers’ inboxes rely on.</p></aside></div></Frame>;
}

function RequestView() {
  return <Frame title="Request an integration" subtitle="Tell us what would save you time"><div className="grid sm:grid-cols-[0.95fr_1.05fr]"><section className="border-b border-border p-4 sm:border-b-0 sm:border-r sm:p-6"><span className="grid h-11 w-11 place-items-center rounded-md bg-primary text-primary-foreground"><Webhook className="h-5 w-5" /></span><h3 className="mt-4 text-lg font-semibold">Need something else?</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Request webhooks, a connection to another business tool, or AI access for a future workflow.</p><div className="mt-5 space-y-2 text-xs">{["Tell us the tool", "Describe what should happen", "Get a reply by email"].map((step, index) => <p key={step} className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">{index + 1}</span>{step}</p>)}</div></section><section className="bg-sidebar p-4 sm:p-6"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Request preview</p><div className="mt-3 rounded-md border border-border bg-card p-4"><p className="text-xs font-semibold">What do you need?</p><p className="mt-3 rounded-md border border-input bg-background p-3 text-xs leading-5 text-muted-foreground">Send a webhook when a new booking is confirmed so our dispatch board updates automatically.</p><div className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground"><Mail className="h-3.5 w-3.5 text-primary" /> We’ll reply to the email you provide.</div></div><Button asChild className="mt-4 w-full"><a href="#request-h">Open request form <ChevronRight /></a></Button><p className="mt-3 text-center text-[10px] text-muted-foreground">Your request goes straight to 3BI support.</p></section></div></Frame>;
}

const views: Record<TabId, () => ReactNode> = { tools: ToolsView, together: TogetherView, ai: AiView, muse: MuseView, standards: StandardsView, request: RequestView };

export function IntegrationsShowcase() {
  const [active, setActive] = useState<TabId>("tools");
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
  return <div className="product-demo"><div role="tablist" aria-label="Explore 3ʙɪ Integrations" className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">{tabs.map((tab, index) => { const selected = active === tab.id; return <Button key={tab.id} ref={(node) => { tabRefs.current[index] = node; }} role="tab" id={`integrations-tab-${tab.id}`} aria-selected={selected} aria-controls={`integrations-panel-${tab.id}`} tabIndex={selected ? 0 : -1} variant={selected ? "default" : "outline"} className="h-12 shrink-0 snap-start px-4 sm:w-full sm:px-2" onClick={() => setActive(tab.id)} onKeyDown={(event) => selectFromKeyboard(event, index)}><tab.icon />{tab.label}</Button>; })}</div><div role="tabpanel" id={`integrations-panel-${active}`} aria-labelledby={`integrations-tab-${active}`} className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"><ActiveView /></div></div>;
}