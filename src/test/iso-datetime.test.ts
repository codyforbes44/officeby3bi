import { describe, expect, it } from "vitest";
import { z } from "zod";
import { isoDateTime } from "@/lib/iso-datetime";

describe("Date-time inputs keep accepting the same forms across validation library upgrades", () => {
  const utc = isoDateTime();
  const any = isoDateTime({ offset: true });

  it("accepts UTC times with or without seconds and fractions", () => {
    for (const v of ["2026-12-14T10:00:00Z", "2026-12-14T10:00:00.000Z", "2026-12-14T10:00Z", "2028-02-29T23:59:59.123456Z"]) expect(utc.safeParse(v).success, v).toBe(true);
  });

  it("accepts offsets only where offsets are allowed, with or without a colon", () => {
    for (const v of ["2026-12-14T10:00:00+02:00", "2026-12-14T10:00:00-0500", "2026-12-14T10:00Z"]) expect(any.safeParse(v).success, v).toBe(true);
    for (const v of ["2026-12-14T10:00:00+02:00", "2026-12-14T10:00:00-0500"]) expect(utc.safeParse(v).success, v).toBe(false);
  });

  it("refuses anything that is not a full date and time", () => {
    for (const v of ["2026-12-14", "2026-12-14T10:00:00", "2026-12-14 10:00:00Z", "2026-02-30T10:00:00Z", "2026-13-01T10:00:00Z", "2026-12-14T24:00:00Z", "2026-12-14T10:00:60Z", "2026-12-14t10:00:00z", "2026-12-14T10:00:00+02", "2026-12-14T10:00:00Z\n", "", 5, null, undefined]) {
      expect(utc.safeParse(v).success, String(v)).toBe(false);
      expect(any.safeParse(v).success, String(v)).toBe(false);
    }
  });
});

describe("Oversized lists are refused without piling up one error per item", () => {
  it("stops counting problems once a capped list is over its limit", () => {
    const ids = z.array(z.string().uuid()).min(1).max(100);
    const r = ids.safeParse(Array.from({ length: 50_000 }, () => 0));
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.length).toBeLessThan(10);
  });
});
