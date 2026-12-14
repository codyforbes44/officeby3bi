import { createFileRoute } from "@tanstack/react-router";

const HEADERS = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" };
const gone = () => new Response("This file link is no longer available.", { status: 404, headers: HEADERS });

/**
 * Opens a Drive file from a signed ticket. Access is re-checked in the database on every
 * request, then the caller is redirected to a storage URL that lives for one minute, so a
 * removed share or a revoked link or key stops working at once.
 */
export const Route = createFileRoute("/api/public/drive-file")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const raw = new URL(request.url).searchParams.get("t") ?? "";
        const { readFileTicket, resolveFileTicket } = await import("@/lib/drive-ticket.server");
        let ticket;
        try {
          ticket = await readFileTicket(raw);
        } catch {
          return new Response("File links aren't set up yet.", { status: 503, headers: HEADERS });
        }
        if (!ticket) return gone();
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const file = await resolveFileTicket(supabaseAdmin, ticket);
        if (!file) return gone();
        const { data } = await supabaseAdmin.storage.from("drive")
          .createSignedUrl(file.path, 60, ticket.d === 1 ? { download: file.name } : undefined);
        if (!data?.signedUrl) return gone();
        return new Response(null, { status: 302, headers: { ...HEADERS, Location: data.signedUrl } });
      },
    },
  },
});
