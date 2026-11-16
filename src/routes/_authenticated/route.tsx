import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { entryDestination } from "@/lib/entry-routing";
import { ThemeProvider } from "@/components/mail/useTheme";

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  // Signed-in pages are private: keep them out of search results.
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      const destination = entryDestination(window.location.hostname, "/");
      throw redirect({ to: "/auth", search: destination === location.pathname ? { redirect: destination } : {}, replace: true });
    }
    return { user: data.user };
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  return <ThemeProvider userId={user.id}><Outlet /></ThemeProvider>;
}
