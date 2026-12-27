import { describe, expect, it } from "vitest";
import { BRAND, parentOrganization } from "@/lib/brand";

describe("Official 3BI contact rules", () => {
  it("routes support to the official mailbox", () => {
    expect(BRAND.supportEmail).toBe("support@3bi.io");
  });
  it("sends system mail from the official outbound address", () => {
    expect(BRAND.systemEmail).toBe("x@3bi.io");
  });
  it("uses the official phone for calls", () => {
    expect(BRAND.phone).toBe("580-217-8444");
    expect(BRAND.callHref).toBe("tel:+15802178444");
  });
  it("uses the official phone for texts", () => {
    expect(BRAND.smsHref).toBe("sms:+15802178444");
  });
  it("links the parent brand to its official website", () => {
    expect(BRAND.name).toBe("Ʒʙɪ (3BI)");
    expect(BRAND.website).toBe("https://3bi.io");
    expect(parentOrganization.url).toBe("https://3bi.io");
  });
  it("provides international-format contact information", () => {
    expect(BRAND.phoneIntl).toBe("+1 580-217-8444");
    expect(BRAND.headquarters).toBe("Headquartered in Durant, Oklahoma, USA");
  });
  it("uses the BookMe production domain", () => {
    expect(BRAND.bookMeWebsite).toBe("https://bookme.bet");
  });
  it("serves worldwide while retaining the factual headquarters address", () => {
    expect(parentOrganization.address.addressLocality).toBe("Durant");
    expect(parentOrganization.address.addressRegion).toBe("OK");
    expect(parentOrganization.areaServed).toBe("Worldwide");
  });
});
import { SERVICES, TOOLS } from "@/components/landing/parent";
describe("parent brand catalog", () => {
  it("lists all 8 Ʒʙɪ tools", () => {
    expect(TOOLS.map((t) => t.name)).toEqual(["BookMe", "Browser", "LinkDen", "Ʒʙɪ", "OS", "PlanIt", "SixVox", "Voice"]);
  });
  it("lists the 6 services with unique slugs", () => {
    expect(SERVICES.map((s) => s.slug)).toEqual(["ai-setup", "websites", "custom-apps", "automation", "security", "social"]);
  });
});
