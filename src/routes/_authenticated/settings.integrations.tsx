import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, KeyRound, Loader2, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createApiKey, revokeApiKey } from "@/lib/apikeys.functions";
import { setAiProvider } from "@/lib/mail.functions";
import { AppShell } from "@/components/mail/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/settings/integrations")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, 
      { title: "Integrations — 3ʙɪ Mail" },
      { name: "description", content: "Create access keys for the 3ʙɪ Mail MCP server and choose your AI engine." },
      { property: "og:title", content: "Integrations — 3ʙɪ Mail" },
      { property: "og:description", content: "Create access keys for the 3ʙɪ Mail MCP server and choose your AI engine." },
    ],
  }),
  component: () => (
    <AppShell>
      <IntegrationsPage />
    </AppShell>
  ),
});

export const MCP_URL = "https://3bi.io/api/public/mcp";
const SCOPES = [
  { id: "read", label: "Read mail" },
  { id: "send", label: "Send mail" },
  { id: "organize", label: "Organize" },
] as const;

function IntegrationsPage() {
  return (
    <div className="app-workspace h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-10 px-4 py-6 pb-[max(6rem,env(safe-area-inset-bottom))] sm:px-6 lg:pb-6">
        <h1 className="font-display text-2xl font-semibold">Integrations</h1>
        <AiEngine />
        <Keys />
      </div>
    </div>
  );
}

function AiEngine() {
  const qc = useQueryClient();
  const save = useServerFn(setAiProvider);
  const { data } = useQuery({
    queryKey: ["profile", "ai"],
    queryFn: async () => (await supabase.from("profiles").select("ai_provider").maybeSingle()).data?.ai_provider ?? "lovable",
  });
  const pick = async (p: "lovable" | "muse") => {
    try {
      await save({ data: { provider: p } });
      qc.setQueryData(["profile", "ai"], p);
      toast.success(p === "muse" ? "AI helpers now use Meta Muse" : "AI helpers now use 3ʙɪ AI");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save");
    }
  };
  const opts = [
    { id: "lovable" as const, t: "3ʙɪ AI", d: "Built in. Fast and reliable." },
    { id: "muse" as const, t: "Meta Muse", d: "Meta's Muse model for summaries, replies and drafts." },
  ];
  return (
    <section aria-labelledby="ai-h" className="space-y-3">
      <h2 id="ai-h" className="flex items-center gap-2 font-display text-lg font-semibold"><Sparkles className="h-4 w-4 text-primary" aria-hidden /> AI engine</h2>
      <p className="text-sm text-muted-foreground">Used by Summarize, Smart reply, Summarize & suggest reply, and Draft with AI.</p>
      <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
        {opts.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={data === o.id}
            onClick={() => pick(o.id)}
            className={`app-card min-h-11 rounded-lg border p-4 text-left transition-colors ${data === o.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted/40"}`}
          >
            <span className="flex items-center justify-between font-medium">{o.t}{data === o.id && <Check className="h-4 w-4 text-primary" aria-hidden />}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{o.d}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

type Key = { id: string; name: string; prefix: string; scopes: string[]; last_used_at: string | null; revoked_at: string | null; created_at: string };

function Keys() {
  const qc = useQueryClient();
  const create = useServerFn(createApiKey);
  const revoke = useServerFn(revokeApiKey);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["read"]);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const { data: keys = [], isLoading } = useQuery({
    queryKey: ["api_keys"],
    queryFn: async () => ((await supabase.from("api_keys").select("id,name,prefix,scopes,last_used_at,revoked_at,created_at").order("created_at", { ascending: false })).data ?? []) as Key[],
  });

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !scopes.length) return;
    setBusy(true);
    try {
      const { key } = await create({ data: { name: name.trim(), scopes: scopes as any } });
      setFresh(key);
      setName("");
      qc.invalidateQueries({ queryKey: ["api_keys"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create key");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="keys-h" className="space-y-4">
      <div>
        <h2 id="keys-h" className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound className="h-4 w-4 text-primary" aria-hidden /> MCP access keys</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Let AI tools like Claude, Cursor or ChatGPT work with your mail. Server address: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{MCP_URL}</code>{" "}
          <Link to="/integrations" hash="mcp" className="text-primary underline-offset-4 hover:underline">Setup guide</Link>
        </p>
      </div>

      {fresh && (
        <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/10 p-4">
          <p className="text-sm font-medium">Copy your key now. You won't see it again.</p>
          <div className="flex gap-2">
            <code className="min-w-0 flex-1 truncate rounded bg-background px-2 py-2 text-xs">{fresh}</code>
            <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(fresh); toast.success("Copied"); }}>
              <Copy className="h-4 w-4" aria-hidden /> Copy
            </Button>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setFresh(null)}>Done</Button>
        </div>
      )}

      <form onSubmit={onCreate} className="app-card space-y-3 rounded-lg border border-border p-4">
        <label className="block text-sm font-medium" htmlFor="key-name">New key name</label>
        <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Claude on my laptop" maxLength={80} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 text-sm font-medium">What can it do?</legend>
          {SCOPES.map((s) => {
            const on = scopes.includes(s.id);
            return (
              <button
                type="button"
                key={s.id}
                aria-pressed={on}
                onClick={() => setScopes((v) => (on ? v.filter((x) => x !== s.id) : [...v, s.id]))}
                className={`min-h-11 rounded-full border px-4 text-sm ${on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
              >
                {s.label}
              </button>
            );
          })}
        </fieldset>
        <Button type="submit" disabled={busy || !name.trim() || !scopes.length}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Create key
        </Button>
      </form>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : keys.length === 0 ? (
        <p className="text-sm text-muted-foreground">No keys yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{k.name} {k.revoked_at && <Badge variant="secondary">Revoked</Badge>}</p>
                <p className="text-xs text-muted-foreground">
                  {k.prefix}… · {k.scopes.join(", ")} · {k.last_used_at ? `last used ${new Date(k.last_used_at).toLocaleString()}` : "never used"}
                </p>
              </div>
              {!k.revoked_at && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Revoke ${k.name}`}
                  onClick={async () => {
                    if (!confirm(`Revoke "${k.name}"? Tools using it stop working right away.`)) return;
                    await revoke({ data: { id: k.id } });
                    qc.invalidateQueries({ queryKey: ["api_keys"] });
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden /> Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
