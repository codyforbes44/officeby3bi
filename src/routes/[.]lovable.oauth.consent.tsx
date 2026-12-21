import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import logoIcon from "@/assets/3bi-connected-orbit-logo.png.asset.json";

const SCOPE_LABELS: Record<string, string> = {
  openid: "Confirm who you are",
  profile: "Share your basic profile",
  email: "Share your email address",
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="public-electric flex min-h-dvh items-center justify-center bg-background bg-[image:var(--gradient-hero)] px-5 py-10 text-foreground">
      <div className="w-full max-w-md space-y-5 rounded-lg border border-primary/20 bg-card/90 p-6 shadow-[var(--shadow-glow)] backdrop-blur-sm sm:p-8">
        <img src={logoIcon.url} alt="3ʙɪ" width={40} height={40} className="h-10 w-10" />
        {children}
      </div>
    </main>
  );
}

export const Route = createFileRoute("/.lovable/oauth/consent")({
  // SSR has no browser session and would redirect signed-in users.
  ssr: false,
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Connect an assistant — Ʒʙɪ" },
      { name: "description", content: "Approve or decline an assistant's request to use your 3ʙɪ account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("This connection link is missing its request ID. Start again from your assistant.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth", search: { next: location.pathname + location.searchStr } });
  },
  loader: async ({ location }) => {
    const authorizationId = new URLSearchParams(location.searchStr).get("authorization_id") ?? "";
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (error) throw error;
    const d = data as { redirect_url?: string; redirect_to?: string; client?: { name?: string }; redirect_uri?: string; scope?: string } | null;
    const immediate = d?.redirect_url ?? d?.redirect_to;
    if (immediate && !d?.client) {
      window.location.replace(immediate);
      return null;
    }
    return d;
  },
  component: Consent,
  pendingComponent: () => (
    <Shell>
      <p className="text-sm text-muted-foreground">Loading this connection request…</p>
    </Shell>
  ),
  errorComponent: ({ error }) => (
    <Shell>
      <h1 className="font-display text-2xl font-semibold">This request can't be opened</h1>
      <p role="alert" className="text-sm text-muted-foreground">
        It may have expired or already been answered. Start the connection again from your assistant.
      </p>
      <p className="text-xs text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
    </Shell>
  ),
});

function Consent() {
  const details = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAccount(data.user?.email ?? null));
  }, []);

  if (!details) {
    return (
      <Shell>
        <p className="text-sm text-muted-foreground">Finishing the connection…</p>
      </Shell>
    );
  }

  const client = details.client?.name?.trim() || "This assistant";
  let host = "";
  try {
    host = details.redirect_uri ? new URL(details.redirect_uri).host : "";
  } catch {
    host = "";
  }
  const scopes = (details.scope ?? "").split(/\s+/).filter(Boolean);

  async function decide(approve: boolean) {
    setBusy(approve ? "approve" : "deny");
    setError(null);
    try {
      const { data, error } = approve
        ? await supabase.auth.oauth.approveAuthorization(authorization_id)
        : await supabase.auth.oauth.denyAuthorization(authorization_id);
      if (error) throw error;
      const r = data as { redirect_url?: string; redirect_to?: string } | null;
      const target = r?.redirect_url ?? r?.redirect_to;
      if (!target) throw new Error("The connection could not be completed. Start again from your assistant.");
      window.location.href = target;
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
  }

  async function switchAccount() {
    await supabase.auth.signOut();
    window.location.href = `/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  }

  return (
    <Shell>
      <div>
        <h1 className="font-display text-2xl font-semibold">Connect {client} to 3ʙɪ</h1>
        <p className="mt-2 text-sm text-muted-foreground">This lets {client} use 3ʙɪ as you.</p>
      </div>
      <dl className="space-y-3 rounded-md border border-border bg-background/40 p-4 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">Signed in as</dt>
          <dd className="flex flex-wrap items-center justify-between gap-2">
            <span className="break-all">{account ?? "…"}</span>
            <button type="button" className="text-primary underline-offset-2 hover:underline" onClick={switchAccount}>
              Use another account
            </button>
          </dd>
        </div>
        {host && (
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Returns to</dt>
            <dd className="break-all">{host}</dd>
          </div>
        )}
      </dl>
      <div className="text-sm">
        <p className="font-medium">{client} will be able to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Read your Mail folders, addresses and messages</li>
          <li>Mark messages read or unread</li>
          <li>See your Calendar events and Drive file names</li>
          {scopes.map((s) => (
            <li key={s}>{SCOPE_LABELS[s] ?? `Additional permission requested: ${s}`}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">It only sees your own account. It cannot send email, delete anything or change your settings.</p>
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button className="h-12 flex-1 text-base" disabled={busy !== null} onClick={() => decide(true)}>
          {busy === "approve" ? "Connecting…" : "Approve"}
        </Button>
        <Button variant="outline" className="h-12 flex-1 text-base" disabled={busy !== null} onClick={() => decide(false)}>
          {busy === "deny" ? "Cancelling…" : "Cancel connection"}
        </Button>
      </div>
    </Shell>
  );
}
