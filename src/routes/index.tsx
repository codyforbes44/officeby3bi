import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/mail/$folder", params: { folder: "inbox" } });
  },
  head: () => ({
    meta: [
      { title: "3ʙɪ Mail — email on your own domain" },
      { name: "description", content: "Send and receive email on your own domain, with AI summaries and replies." },
      { property: "og:title", content: "3ʙɪ Mail — email on your own domain" },
      { property: "og:description", content: "Send and receive email on your own domain, with AI summaries and replies." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://inbox.3bi.io/og.jpg" },
      { name: "twitter:image", content: "https://inbox.3bi.io/og.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
