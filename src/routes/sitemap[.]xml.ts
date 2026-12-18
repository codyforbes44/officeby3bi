import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { BRAND } from "@/lib/brand";
import { SERVICES } from "@/components/landing/parent";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

const BASE_URL = BRAND.website;

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries = sitemapStaticPaths(router).map((path) => ({ path }))
          .concat(SERVICES.map((s) => ({ path: `/services/${s.slug}` })));
        if (entries.length === 0) {
          return new Response("No public pages included in sitemap", { status: 404, headers: { "Cache-Control": "no-store" } });
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});