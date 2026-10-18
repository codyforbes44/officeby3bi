import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/oauth/gmail/return")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Connecting Gmail — 3ʙɪ Mail" },
      { name: "description", content: "Finishing your Gmail connection." },
      { property: "og:title", content: "Connecting Gmail — 3ʙɪ Mail" },
      { property: "og:description", content: "Finishing your Gmail connection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OAuthReturn,
});

function OAuthReturn() {
  const [message, setMessage] = useState("Finishing connection…");
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const notify = (type: "appUserConnectorOAuthComplete" | "appUserConnectorOAuthFailed", code?: string) => {
      window.opener?.postMessage({ type, connectorId: "google_mail", code: code ?? null }, window.location.origin);
      window.close();
    };
    if (params.get("success") !== "true") {
      setMessage(params.get("error") ?? "Gmail connection didn't complete.");
      notify("appUserConnectorOAuthFailed");
      return;
    }
    const code = params.get("code");
    if (!code) {
      if (params.get("offline_access_allowed") === "false") return notify("appUserConnectorOAuthComplete");
      setMessage("Connection finished without a code.");
      notify("appUserConnectorOAuthFailed");
      return;
    }
    notify("appUserConnectorOAuthComplete", code);
  }, []);
  return <main className="public-electric home-signal grid min-h-dvh place-items-center bg-background p-8 text-foreground"><p className="rounded-lg border border-primary/20 bg-card/90 px-6 py-5 text-center text-sm text-muted-foreground shadow-[var(--shadow-glow)]">{message}</p></main>;
}
