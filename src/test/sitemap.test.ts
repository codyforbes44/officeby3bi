import { describe, expect, it } from "vitest";
import { sitemapXML, isSitemapRouteIncluded } from "@/lib/sitemap";
import type { AnyRoute } from "@tanstack/react-router";

describe("published sitemap", () => {
  it("uses the published origin and omits invented change dates", () => {
    const xml = sitemapXML("https://officeby3bi.lovable.app", [{ path: "/" }, { path: "/contact" }]);
    expect(xml).toContain("<loc>https://officeby3bi.lovable.app/contact</loc>");
    expect(xml).not.toContain("<lastmod>");
  });
  it("never includes a child of the excluded account subtree", () => {
    const parent = { options: { staticData: { sitemap: "exclude-subtree" } } };
    const child = { options: { staticData: { sitemap: true } }, parentRoute: parent } as unknown as AnyRoute;
    expect(isSitemapRouteIncluded(child)).toBe(false);
  });
  it("rejects off-site paths", () => {
    expect(() => sitemapXML("https://officeby3bi.lovable.app", [{ path: "//other.example/" }])).toThrow("Invalid sitemap path");
  });
});