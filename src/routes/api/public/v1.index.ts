import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/v1/")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => {
        const { REST_CORS } = await import("@/lib/keyapi.server");
        return new Response(null, { status: 204, headers: REST_CORS });
      },
      GET: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { handleRest } = await import("@/lib/keyapi.server");
        return handleRest(supabaseAdmin, request, null);
      },
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { handleRest } = await import("@/lib/keyapi.server");
        return handleRest(supabaseAdmin, request, null);
      },
    },
  },
});
