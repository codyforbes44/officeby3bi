import * as rruleNs from "rrule";

// rrule ships CommonJS on the server and ESM in the browser; normalize both.
const rrule = ((rruleNs as unknown as { default?: typeof rruleNs }).default ?? rruleNs) as typeof rruleNs;
const { RRule, rrulestr } = rrule;

export type Repeat = "none" | "daily" | "weekly" | "monthly" | "yearly";

export const REPEAT_LABEL: Record<Repeat, string> = {
  none: "Does not repeat",
  daily: "Every day",
  weekly: "Every week",
  monthly: "Every month",
  yearly: "Every year",
};

const FREQ: Record<Exclude<Repeat, "none">, number> = {
  daily: RRule.DAILY,
  weekly: RRule.WEEKLY,
  monthly: RRule.MONTHLY,
  yearly: RRule.YEARLY,
};

export function repeatToRule(r: Repeat): string | null {
  if (r === "none") return null;
  return new RRule({ freq: FREQ[r] }).toString().replace(/^RRULE:/, "");
}

export function ruleToRepeat(rule: string | null | undefined): Repeat {
  if (!rule) return "none";
  const m = /FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)/.exec(rule);
  return m ? (m[1]!.toLowerCase() as Repeat) : "none";
}

/** Start times of every occurrence overlapping [from, to). Non-repeating events return their own start if it overlaps. */
export function occurrences(start: Date, end: Date, rule: string | null, from: Date, to: Date): Date[] {
  const dur = end.getTime() - start.getTime();
  if (!rule) return start < to && end > from ? [start] : [];
  try {
    const r = rrulestr(rule, { dtstart: start });
    return r.between(new Date(from.getTime() - dur), to, true).filter((d) => d.getTime() + dur > from.getTime());
  } catch {
    return start < to && end > from ? [start] : [];
  }
}
