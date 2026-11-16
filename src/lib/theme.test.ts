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

import { parseDensity, READER_TEXT } from "./theme";
describe("density", () => {
  it("defaults to compact", () => { expect(parseDensity(null)).toBe("compact"); expect(parseDensity("huge")).toBe("compact"); });
  it("reading text grows with density", () => {
    expect(READER_TEXT.comfortable.size).toBeGreaterThan(READER_TEXT.compact.size);
    expect(READER_TEXT.expanded.size).toBeGreaterThan(READER_TEXT.comfortable.size);
    expect(READER_TEXT.expanded.lineHeight).toBeGreaterThan(READER_TEXT.comfortable.lineHeight);
  });
});
