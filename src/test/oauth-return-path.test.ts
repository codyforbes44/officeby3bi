import { describe, expect, it } from "vitest";
import { consentReturnPath, oauthReturnPath } from "@/lib/oauth-return-path";

describe("sign-in return path for assistant connections", () => {
  it("keeps the approval page with its authorization id", () => {
    expect(consentReturnPath("/.lovable/oauth/consent?authorization_id=abc")).toBe("/.lovable/oauth/consent?authorization_id=abc");
  });
  it("rejects other sites and other pages", () => {
    expect(oauthReturnPath("//evil.example/x")).toBe("/");
    expect(oauthReturnPath("/\\evil.example/")).toBe("/");
    expect(oauthReturnPath("https://evil.example/")).toBe("/");
    expect(consentReturnPath("/admin")).toBeNull();
    expect(consentReturnPath("//evil.example/.lovable/oauth/consent?x=1")).toBeNull();
  });
});
