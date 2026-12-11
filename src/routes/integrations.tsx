import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Code2, Navigation, Bot, KeyRound, Mail, Send, Sparkles, FolderInput, Globe, Inbox, CalendarDays, Video, HardDrive, MapPin, Smartphone, Bell, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { InquiryForm } from "@/components/landing/InquiryForm";
import { CtaBand, Faq } from "@/components/landing/ProductPage";
import { HeroBackdrop } from "@/components/landing/ProductPage";
import { IntegrationsShowcase } from "@/components/landing/IntegrationsShowcase";
import showcase from "@/assets/integrations-showcase.jpg";
import { BRAND } from "@/lib/brand";
import { API_URL, MCP_KEY_URL, MCP_SIGNIN_URL } from "@/lib/mcp-urls";

const TITLE = "3ʙɪ Integrations — Works with the tools you already use";
const OG = "https://3bi.io/og-integrations.jpg?v=11";
const DESC = "Every way 3ʙɪ connects: MCP server for AI tools, Meta Muse, Gmail, any domain provider, calendar invites for Google, Apple and Outlook, Meets, Drive and Mapbox-powered Maps.";

export const Route = createFileRoute("/integrations")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${BRAND.appWebsite}/integrations` },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: OG },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: OG },
    ],
    links: [{ rel: "canonical", href: `${BRAND.appWebsite}/integrations` }],
  }),
  component: IntegrationsPage,
});

const URL_ = MCP_KEY_URL;

const claude = `{
  "mcpServers": {
    "3bi-mail": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${URL_}",
               "--header", "Authorization: Bearer YOUR_KEY"]
    }
  }
}`;
const cursor = `{
  "mcpServers": {
    "3bi-mail": {
      "url": "${URL_}",
      "headers": { "Authorization": "Bearer YOUR_KEY" }
    }
  }
}`;
const curl = `curl ${URL_} \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;

const API_ = API_URL;
const rest = `# What can this key do?
curl ${API_} -H "Authorization: Bearer YOUR_KEY"

# Run one action
curl -X POST ${API_} \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"action":"list_emails","folder":"inbox","limit":10}'`;

const TOOLS = [
  { icon: Mail, t: "Read mail", d: "list_addresses, list_emails, get_email — search any folder or address and open messages." },
  { icon: Send, t: "Send mail", d: "send_email — send or reply from your own-domain addresses and aliases." },
  { icon: FolderInput, t: "Organize", d: "move_emails, mark_read, report_spam, not_spam — keep the inbox tidy." },
];

const CONNECTS = [
  { icon: Globe, t: "Any domain provider", d: "GoDaddy, Cloudflare, Namecheap, Squarespace and more — add a few records, no transfer." },
  { icon: Inbox, t: "Keep Outlook or Google mail", d: "Use a subdomain like inbox.yourbusiness.com so your existing mail keeps working." },
  { icon: Mail, t: "Gmail", d: "Sign in with Google to read your Gmail in 3ʙɪ, move messages to Gmail Trash and tidy up with AI you approve." },
  { icon: CalendarDays, t: "Google, Apple & Outlook calendars", d: "Every booking confirmation includes an invite that adds to any calendar app." },
  { icon: Navigation, t: "Mapbox", d: "Maps, place search and live-traffic directions that stay fast under heavy traffic." },
  { icon: Smartphone, t: "Install on any device", d: "Add 3ʙɪ to your home screen on iPhone, Android, Mac or Windows — with notifications." },
];

const TOGETHER = [
  { a: Video, b: CalendarDays, t: "Meets → Calendar", d: "Events and bookings get a video link automatically." },
  { a: HardDrive, b: Mail, t: "Drive → Mail", d: "Attach Drive files and save received attachments in one tap." },
  { a: MapPin, b: CalendarDays, t: "Maps → Bookings", d: "In-person bookings show a map and a directions link." },
  { a: Video, b: HardDrive, t: "Meets → Drive", d: "Recordings land in a Meet Recordings folder." },
  { a: Sparkles, b: Mail, t: "Meets → Mail", d: "AI notes arrive in your inbox from your own address." },
  { a: Sparkles, b: Video, t: "All five → 3ʙɪ OS", d: "Mail, Calendar, Drive, Meets and Maps on one screen — TV, PC or phone." },
];

function Code({ label, children }: { label: string; children: string }) {
  return (
    <figure className="min-w-0 space-y-2">
      <figcaption className="text-sm font-medium">{label}</figcaption>
      <pre className="overflow-x-auto rounded-lg border border-border bg-card p-4 text-xs leading-relaxed"><code>{children}</code></pre>
    </figure>
  );
}

function Card({ icon: I, t, d }: { icon: typeof Mail; t: string; d: string }) {
  return (
    <div className="w-[78%] shrink-0 snap-start rounded-2xl border border-border bg-card p-5 sm:w-auto">
      <I className="h-6 w-6 text-primary" aria-hidden />
      <h3 className="mt-3 font-semibold">{t}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{d}</p>
    </div>
  );
}

const ROW = "-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-4";
const H2 = "flex items-center gap-2 font-display text-2xl font-semibold sm:text-4xl";

function IntegrationsPage() {
  return (
    <div className="public-electric min-h-dvh overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main id="main">
        <section className="relative overflow-hidden">
          <HeroBackdrop src={showcase} />
          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 md:pt-16 lg:pb-16">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Integrations</p>
            <h1 className="mt-4 max-w-3xl text-balance font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">Works with the <span className="text-primary">tools you already use</span>.</h1>
            <p className="mt-4 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">Keep your domain, your calendar app and your Gmail. 3ʙɪ connects to them — and its five apps connect to each other — with nothing extra to install.</p>
            <h2 className="mt-10 font-display text-2xl font-semibold sm:text-3xl">See it in action</h2>
            <div className="mt-5"><IntegrationsShowcase /></div>
          </div>
        </section>

        <section id="connect" aria-labelledby="connect-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="connect-h" className={H2}>Everyday tools</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Built in — just sign in or copy a few records.</p>
            <div className={ROW}>{CONNECTS.map((c) => <Card key={c.t} {...c} />)}</div>
          </div>
        </section>

        <section id="together" aria-labelledby="together-h" className="scroll-mt-20 border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="together-h" className={H2}>Apps that work together</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Mail, Calendar, Drive, Meets and Maps share one account, so they hand work to each other.</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {TOGETHER.map(({ a: A, b: B, t, d }) => (
                <li key={t} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
                  <span className="flex shrink-0 items-center gap-1 text-primary"><A className="h-5 w-5" aria-hidden /><ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /><B className="h-5 w-5" aria-hidden /></span>
                  <span className="min-w-0"><span className="block font-semibold">{t}</span><span className="mt-0.5 block text-sm text-muted-foreground">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="mcp" aria-labelledby="mcp-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="mcp-h" className={H2}><Bot className="h-7 w-7 shrink-0 text-primary" aria-hidden /> AI tools</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Let AI assistants like Claude, Cursor or ChatGPT-style tools read, send and tidy your 3ʙɪ Mail — with a personal key you can turn off any time.</p>
            <div className={ROW}>{TOOLS.map((c) => <Card key={c.t} {...c} />)}</div>
            <h3 className="mt-10 font-display text-lg font-semibold">Two ways to connect</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2 lg:gap-4">
              <div className="min-w-0 rounded-2xl border border-border bg-card p-5">
                <p className="font-semibold">Sign in and approve</p>
                <p className="mt-1 text-sm text-muted-foreground">For assistants with an "add connector" or "MCP URL" box. No key to paste.</p>
                <code className="mt-3 block break-all rounded-lg bg-muted px-3 py-2 text-xs">{MCP_SIGNIN_URL}</code>
                <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                  <li>Paste the address into your assistant.</li>
                  <li>Sign in to 3ʙɪ when it asks.</li>
                  <li>Approve the connection.</li>
                </ol>
                <p className="mt-3 text-sm text-muted-foreground">It can read your mail, calendar events and Drive file names, and mark mail read or unread. It can't send or delete.</p>
              </div>
              <div className="min-w-0 rounded-2xl border border-border bg-card p-5">
                <p className="font-semibold">Use an access key</p>
                <p className="mt-1 text-sm text-muted-foreground">For tools that take an address plus a key, and when the tool should send, organize or delete.</p>
                <code className="mt-3 block break-all rounded-lg bg-muted px-3 py-2 text-xs">{MCP_KEY_URL}</code>
                <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                  <li>Create a key in 3ʙɪ Mail → Integrations.</li>
                  <li>Paste the address into your tool.</li>
                  <li>Add the key as <span className="break-all">Authorization: Bearer YOUR_KEY</span>.</li>
                </ol>
                <p className="mt-3 text-sm text-muted-foreground">You choose what the key can do when you create it.</p>
              </div>
            </div>
            <ol className="mt-8 space-y-3 text-sm">
              <li className="flex gap-3"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span className="min-w-0"><strong>Create a key</strong> in 3ʙɪ Mail → Integrations and pick what it can do: read, send or organize mail, or full access to Mail, Calendar and Drive. It's shown once.</span></li>
              <li className="flex gap-3"><Bot className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span className="min-w-0"><strong>Add it to your AI tool</strong> using the setup below.</span></li>
            </ol>
            <details className="group mt-6 rounded-2xl border border-border bg-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                <Code2 className="h-5 w-5 shrink-0 text-primary" aria-hidden /><span className="min-w-0 flex-1">For developers: setup code</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden />
              </summary>
              <div className="min-w-0 space-y-6 border-t border-border p-5">
                <p className="break-words text-sm text-muted-foreground">Server: <code className="rounded bg-muted px-1.5 py-0.5">{URL_}</code> (Model Context Protocol, Streamable HTTP) with header <code className="rounded bg-muted px-1.5 py-0.5">Authorization: Bearer YOUR_KEY</code>.</p>
                <div className="grid gap-6 md:grid-cols-2">
                  <Code label="Cursor / Windsurf / VS Code">{cursor}</Code>
                  <Code label="Claude Desktop">{claude}</Code>
                </div>
                <Code label="Test with curl">{curl}</Code>
                <p className="break-words text-sm text-muted-foreground">Web API for any app or script: <code className="rounded bg-muted px-1.5 py-0.5">{API_}</code>. The same key and the same actions, sent as plain JSON.</p>
                <Code label="Web API">{rest}</Code>
              </div>
            </details>
            <p className="mt-6 text-sm text-muted-foreground">Keys only see the account that created them. Revoke one and it stops working immediately. Limited keys work with Mail. A full access key also reaches Calendar and Drive and can delete, so share it only with tools you trust.</p>
            <Button asChild className="mt-4 h-12 w-full sm:w-auto"><Link to="/settings/integrations">Create an access key</Link></Button>
          </div>
        </section>

        <section id="muse" aria-labelledby="muse-h" className="scroll-mt-20 border-t border-border/60 bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="muse-h" className={H2}><Sparkles className="h-7 w-7 shrink-0 text-primary" aria-hidden /> Meta Muse</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Choose Meta's Muse model for 3ʙɪ's AI helpers: summaries, key dates, suggested replies, drafts and mailbox organizing you review before anything changes.</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {["Switch any time in Integrations → AI engine. 3ʙɪ AI stays the default.", "Each answer shows which engine wrote it.", "If Muse can't answer, you get a clear message — 3ʙɪ never quietly switches."].map((x) => (
                <li key={x} className="rounded-2xl border border-border bg-card p-4 text-sm">{x}</li>
              ))}
            </ul>
            <Button asChild variant="secondary" className="mt-6 h-12 w-full sm:w-auto"><Link to="/settings/integrations">Choose your AI engine</Link></Button>
          </div>
        </section>

        <section id="email" aria-labelledby="email-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="email-h" className={H2}><Bell className="h-7 w-7 shrink-0 text-primary" aria-hidden /> Email standards</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">The rules big inboxes expect, handled for you.</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {["Signed mail (SPF & DKIM)", "One-click unsubscribe", "Threaded replies in any mail app", "Calendar invites (.ics)"].map((x) => (
                <li key={x} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">{x}</li>
              ))}
            </ul>
          </div>
        </section>

        <Faq items={[
          { q: "Do I need to be technical?", a: "No. Most connections are built in — you sign in with Google or copy a few records into your domain provider, and we check them for you." },
          { q: "Do I have to move my domain?", a: "No. Your domain stays where it is. You only add a few records." },
          { q: "Can I keep Google or Outlook mail?", a: "Yes. Use a subdomain like inbox.yourbusiness.com for 3ʙɪ so your existing mail keeps working." },
          { q: "Which AI tools work with 3ʙɪ?", a: "Any tool that supports the Model Context Protocol, like Claude Desktop, Cursor, Windsurf and VS Code. Today they can work with your Mail." },
          { q: "What if I need something that isn't listed?", a: "Tell us with the form below — requests go straight to our team." },
        ]} />

        <section aria-labelledby="request-h" id="request-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
            <h2 className={H2}><Webhook className="h-7 w-7 shrink-0 text-primary" aria-hidden /> Request an integration</h2>
            <p className="mt-2 text-muted-foreground">Need webhooks, AI access to Calendar or Drive, or something else? Tell us what you need.</p>
            <div className="mt-6"><InquiryForm /></div>
          </div>
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
