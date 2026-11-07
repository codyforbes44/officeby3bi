import { describe, expect, it } from "vitest";
import { entryDestination, safeEntryDestination } from "@/lib/entry-routing";

describe("Product host entry routing", () => {
  it.each([
    ["inbox.3bi.io", "/mail/inbox"],
    ["calendar.3bi.io", "/calendar"],
    ["drive.3bi.io", "/drive"],
    ["maps.3bi.io", "/maps"],
    ["meet.3bi.io", "/meet"],
  ])("routes only the root of %s to %s", (host, destination) => {
    expect(entryDestination(host, "/")).toBe(destination);
    expect(entryDestination(host, "/auth")).toBeUndefined();
    expect(entryDestination(host, destination)).toBeUndefined();
  });

  it.each(["3bi.io", "www.3bi.io", "office.3bi.io", "officeby3bi.lovable.app", "calendar.example.com", "drive.example.com", "meet.example.com", "maps.example.com", "inbox.3bi.io.evil.com"])("leaves %s unchanged", (host) => {
    expect(entryDestination(host, "/")).toBeUndefined();
  });

  it.each(["/mail/inbox", "/calendar", "/drive", "/maps", "/meet"])("preserves the safe post-login destination %s", (destination) => {
    expect(safeEntryDestination(destination)).toBe(destination);
  });

  it.each(["https://evil.com", "//evil.com", "/admin", undefined])("rejects unintended post-login destinations %s", (destination) => {
    expect(safeEntryDestination(destination)).toBeUndefined();
  });
});