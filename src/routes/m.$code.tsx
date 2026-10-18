import { createFileRoute } from "@tanstack/react-router";
import { MeetingPage } from "@/components/meet/MeetingPage";

const TITLE = "Join a 3ʙɪ meeting";
const DESC = "Join your meeting with one link — no account needed. Check your camera and mic, then wait for the host.";

export const Route = createFileRoute("/m/$code")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <MeetingPage code={Route.useParams().code} />,
});
