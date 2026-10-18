import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PENDING_DOMAIN_KEY } from "@/components/landing/DomainStart";
import { toast } from "sonner";
import { addDomain } from "@/lib/mail.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const SKIP_KEY = "3bi-welcome-skipped";

export const Route = createFileRoute("/_authenticated/welcome")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ name: "twitter:card", content: "summary" }, { property: "og:type", content: "website" }, 
      { title: "Welcome to 3ʙɪ" },
      { name: "description", content: "Connect your first domain to start sending and receiving mail." },
      { property: "og:title", content: "Welcome to 3ʙɪ" },
      { property: "og:description", content: "Connect your first domain to start sending and receiving mail." },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const add = useServerFn(addDomain);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const d = localStorage.getItem(PENDING_DOMAIN_KEY);
    if (d) setName(d);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r: any = await add({ data: { name } });
      localStorage.removeItem(PENDING_DOMAIN_KEY);
      qc.invalidateQueries({ queryKey: ["domains"] });
      toast.success("Domain added — copy these records to your domain provider.");
      navigate({ to: "/domains", search: { d: r?.id } });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="secure-electric flex min-h-dvh items-center justify-center bg-background px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="app-card w-full max-w-lg rounded-lg border border-border bg-card p-5 sm:p-8">
        <ol className="mb-6 flex gap-2 text-xs" aria-label="Setup steps">
          {["Domain", "DNS records", "First address"].map((t, i) => (
            <li key={t} className={`flex-1 rounded-full border px-2 py-1 text-center ${i === 0 ? "border-primary bg-primary/15 font-semibold text-primary" : "border-border text-muted-foreground"}`}>
              {i + 1}. {t}
            </li>
          ))}
        </ol>
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Globe className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold">Add your first domain</h1>
        <p className="mt-2 text-muted-foreground">
          3ʙɪ Mail sends and receives on domains you own. You can add as many as you like later.
        </p>
        <form onSubmit={submit} className="mt-6 flex gap-2">
          <Input autoFocus placeholder="mail.yourdomain.com" value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={busy || !name}>
            {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Continue
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          Already get mail on this domain elsewhere? Use a subdomain so existing mail isn't affected.
        </p>
        <button
          className="mt-6 text-sm text-muted-foreground underline hover:text-foreground"
          onClick={() => {
            localStorage.setItem(SKIP_KEY, "1");
            localStorage.removeItem(PENDING_DOMAIN_KEY);
            navigate({ to: "/mail/$folder", params: { folder: "inbox" } });
          }}
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
