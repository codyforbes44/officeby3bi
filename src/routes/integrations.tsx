import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, KeyRound, Mail, Send, Sparkles, FolderInput } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";

const TITLE = "Integrations — MCP server & Meta Muse | 3ʙɪ Mail";
const DESC = "Connect Claude, Cursor or ChatGPT to your domain mail with the 3ʙɪ Mail MCP server, and use Meta Muse for AI summaries and replies.";

export const Route = createFileRoute("/integrations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://3bi.io/integrations" }],
  }),
  component: IntegrationsPage,
});

const URL_ = "https://3bi.io/api/public/mcp";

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

const TOOLS = [
  { icon: Mail, t: "Read mail", d: "list_addresses, list_emails, get_email — search any folder or address and open messages." },
  { icon: Send, t: "Send mail", d: "send_email — send or reply from your own-domain addresses and aliases." },
  { icon: FolderInput, t: "Organize", d: "move_emails, mark_read, report_spam, not_spam — keep the inbox tidy." },
];

function Code({ label, children }: { label: string; children: string }) {
  return (
    <figure className="space-y-2">
      <figcaption className="text-sm font-medium">{label}</figcaption>
      <pre className="overflow-x-auto rounded-lg border border-border bg-card p-4 text-xs leading-relaxed"><code>{children}</code></pre>
    </figure>
  );
}

function IntegrationsPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main id="main">
        <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <p className="mb-3 text-sm font-medium text-primary">Integrations</p>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Your mail, wherever you work.</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Let your AI tools read, send and organize mail on your own domain, and choose the AI model behind 3ʙɪ Mail's helpers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild><a href="#mcp">MCP for developers</a></Button>
            <Button asChild variant="secondary"><a href="#muse">Meta Muse</a></Button>
          </div>
        </section>

        <section id="mcp" aria-labelledby="mcp-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6">
            <div>
              <h2 id="mcp-h" className="flex items-center gap-2 font-display text-3xl font-semibold"><Bot className="h-7 w-7 text-primary" aria-hidden /> MCP server</h2>
              <p className="mt-3 text-muted-foreground">
                3ʙɪ Mail speaks the Model Context Protocol (Streamable HTTP). Any MCP client can connect with a personal access key.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {TOOLS.map(({ icon: I, t, d }) => (
                <div key={t} className="rounded-lg border border-border bg-card p-5">
                  <I className="h-5 w-5 text-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </div>
              ))}
            </div>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span><strong>Create a key</strong> in 3ʙɪ Mail → Integrations. Pick what it can do: read, send, organize. The key is shown once.</span></li>
              <li className="flex gap-3"><Bot className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span><strong>Add the server</strong> <code className="rounded bg-muted px-1.5 py-0.5">{URL_}</code> to your tool with the header <code className="rounded bg-muted px-1.5 py-0.5">Authorization: Bearer YOUR_KEY</code>.</span></li>
            </ol>
            <div className="grid gap-6 md:grid-cols-2">
              <Code label="Cursor / Windsurf / VS Code">{cursor}</Code>
              <Code label="Claude Desktop">{claude}</Code>
            </div>
            <Code label="Test with curl">{curl}</Code>
            <p className="text-sm text-muted-foreground">Keys only see the account that created them. Revoke a key at any time and it stops working immediately.</p>
            <Button asChild><Link to="/settings/integrations">Create an access key</Link></Button>
          </div>
        </section>

        <section id="muse" aria-labelledby="muse-h" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-6">
            <h2 id="muse-h" className="flex items-center gap-2 font-display text-3xl font-semibold"><Sparkles className="h-7 w-7 text-primary" aria-hidden /> Meta Muse</h2>
            <p className="text-muted-foreground">
              Use Meta's Muse model for every AI helper in 3ʙɪ Mail: email summaries, key details and deadlines, suggested replies, and drafts from a short prompt.
            </p>
            <ul className="space-y-2 text-sm">
              <li>• Switch any time in <strong>Integrations → AI engine</strong>. 3ʙɪ AI stays the default.</li>
              <li>• Each answer shows which engine wrote it.</li>
              <li>• If Muse can't answer, you get a clear message. 3ʙɪ Mail never quietly switches engines.</li>
            </ul>
            <Button asChild variant="secondary"><Link to="/settings/integrations">Choose your AI engine</Link></Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
