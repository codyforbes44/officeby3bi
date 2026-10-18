import { createFileRoute } from "@tanstack/react-router";
import { MeetingPage } from "@/components/meet/MeetingPage";

const TITLE = "Join a 3ʙɪ personal room";
const DESC = "Join this personal meeting room with one link — no account needed.";

export const Route = createFileRoute("/r/$slug")({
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
  component: () => <MeetingPage code={Route.useParams().slug} slug />,
});
