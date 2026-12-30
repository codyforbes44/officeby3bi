import { ConnectedOrbitLogo } from "@/components/ConnectedOrbitLogo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInWithAddress } from "@/lib/auth.functions";
import { z } from "zod";
import { PENDING_DOMAIN_KEY } from "@/components/landing/DomainStart";
import { BRAND } from "@/lib/brand";
import { OAUTH_NEXT_KEY, consentReturnPath } from "@/lib/oauth-return-path";
import { ENTRY_DESTINATIONS, ENTRY_RETURN_KEY, safeEntryDestination } from "@/lib/entry-routing";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: z.object({ domain: z.string().max(253).optional(), mode: z.enum(["in", "up"]).optional(), redirect: z.enum(ENTRY_DESTINATIONS).optional().catch(undefined), next: z.string().max(2000).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "Sign in — Ʒʙɪ" },
      { name: "description", content: "Sign in or create your 3ʙɪ account for Mail, Calendar, Drive, Meets and Maps." },
      { property: "og:title", content: "Sign in — Ʒʙɪ" },
      { property: "og:description", content: "Sign in or create your 3ʙɪ account for Mail, Calendar, Drive, Meets and Maps." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${BRAND.website}/auth` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${BRAND.website}/auth` }],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"in" | "up">(search.mode ?? "in");
  // Assistant-connection approvals come back here; only that page is an allowed target.
  const next = consentReturnPath(search.next);
  const goIn = () => {
    const approval = next ?? consentReturnPath(sessionStorage.getItem(OAUTH_NEXT_KEY));
    if (approval) {
      sessionStorage.removeItem(OAUTH_NEXT_KEY);
      window.location.replace(approval);
      return;
    }
    const destination = search.redirect ?? safeEntryDestination(sessionStorage.getItem(ENTRY_RETURN_KEY));
    if (destination) {
      sessionStorage.removeItem(ENTRY_RETURN_KEY);
      if (destination === "/mail/inbox") navigate({ to: "/mail/$folder", params: { folder: "inbox" }, replace: true });
      else navigate({ to: destination, replace: true });
      return;
    }
    if (localStorage.getItem(PENDING_DOMAIN_KEY)) navigate({ to: "/welcome" });
    else navigate({ to: "/mail/$folder", params: { folder: "inbox" } });
  };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goIn();
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) goIn();
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, search.redirect, next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          // Fall back to signing in with one of your own mail addresses.
          const r = await signInWithAddress({ data: { email, password } }).catch(() => null);
          if (!r?.ok) throw error;
          const { error: e2 } = await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
          if (e2) throw e2;
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: next ? new URL(next, window.location.origin).href : window.location.origin },
        });
        if (error) throw error;
        if (!data.session) toast.success("Check your inbox to confirm your email.");
      }
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (next) sessionStorage.setItem(OAUTH_NEXT_KEY, next);
    else sessionStorage.removeItem(OAUTH_NEXT_KEY);
    if (search.redirect) sessionStorage.setItem(ENTRY_RETURN_KEY, search.redirect);
    else sessionStorage.removeItem(ENTRY_RETURN_KEY);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (result.error) toast.error(result.error.message ?? "Google sign-in failed");
  }

  return (
    <div className="public-electric grid min-h-dvh overflow-hidden bg-background text-foreground lg:grid-cols-2">
      <div className="home-signal relative hidden flex-col justify-between border-r border-primary/20 bg-sidebar p-12 lg:flex">
        <a href="/" className="flex items-center gap-3 font-display text-2xl font-bold">
          <ConnectedOrbitLogo size={36} alt="" className="h-9 w-9" />
          <span className="text-primary">3ʙɪ</span>
        </a>
        <div>
          <p className="font-display text-5xl font-semibold leading-tight text-foreground">
            Your business,
            <br />
            your domain.
          </p>
          <p className="mt-4 max-w-md text-muted-foreground">
            One account opens Mail, Calendar, Drive, Meets and Maps — on the domain you already own.
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Email at hello@yourbusiness", "Booking pages guests use without an account", "Private files and share links", "Video meetings with AI notes", "Live-traffic directions"].map((x) => (
              <li key={x} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />{x}</li>
            ))}
          </ul>
        </div>
        <a href={BRAND.website} className="text-xs text-muted-foreground">Part of {BRAND.name}</a>
      </div>
      <div className="relative flex flex-col items-center justify-center bg-[image:var(--gradient-hero)] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
        <a href="/" className="mb-8 flex min-h-11 items-center gap-2 font-display text-2xl font-bold lg:hidden">
          <ConnectedOrbitLogo size={32} alt="" className="h-8 w-8" />
          <span className="text-primary">3ʙɪ</span>
        </a>
        <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-lg border border-primary/20 bg-card/90 p-5 shadow-[var(--shadow-glow)] backdrop-blur-sm sm:p-7">
          <div>
            <h1 className="font-display text-2xl font-semibold">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
            <p className="text-sm text-muted-foreground">
              {mode === "in" ? "Sign in to Mail, Calendar, Drive, Meets and Maps." : "Free during early access. No card required."}
            </p>
            {search.domain && (
              <p className="mt-3 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
                Setting up <span className="font-semibold text-primary">{search.domain}</span> — next you'll get its DNS records.
              </p>
            )}
          </div>
          <Button type="button" variant="outline" className="h-12 w-full text-base" onClick={google}>
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" inputMode="email" required className="h-12 text-base" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              required
              minLength={6}
              className="h-12 text-base"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
            {busy ? "Please wait…" : mode === "in" ? "Sign in" : "Sign up"}
          </Button>
          <button
            type="button"
            className="min-h-11 w-full text-center text-sm text-muted-foreground hover:text-foreground"
            onClick={() => setMode(mode === "in" ? "up" : "in")}
          >
            {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
          </button>
        </form>
        <div className="mt-5 flex max-w-sm flex-wrap justify-center gap-x-4 text-sm text-muted-foreground">
          <a href={`mailto:${BRAND.supportEmail}`} className="inline-flex min-h-11 items-center">{BRAND.supportEmail}</a>
          <a href={BRAND.callHref} className="inline-flex min-h-11 items-center">{BRAND.phoneIntl}</a>
          <a href={BRAND.smsHref} className="inline-flex min-h-11 items-center">Text us</a>
          <Link to="/how-to-set-up-email-with-own-domain" className="inline-flex min-h-11 w-full items-center justify-center text-center hover:text-primary">How to set up email with your own domain</Link>
        </div>
      </div>
    </div>
  );
}
