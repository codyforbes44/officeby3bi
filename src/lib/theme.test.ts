import { describe, expect, it } from "vitest";
import { parseTheme, resolveTheme } from "./theme";

describe("theme", () => {
  it("public pages are always dark", () => expect(resolveTheme("light", true, false)).toBe("dark"));
  it("signed-in light preference is light", () => expect(resolveTheme("light", false, true)).toBe("light"));
  it("system follows the device", () => {
    expect(resolveTheme("system", true, true)).toBe("light");
    expect(resolveTheme("system", false, true)).toBe("dark");
  });
  it("unknown values default to dark", () => expect(parseTheme("blue")).toBe("dark"));
});
