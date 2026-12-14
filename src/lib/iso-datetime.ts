import { z } from "zod";

// The date-time forms this app has always accepted: seconds and fractions are optional, and an offset may be written with or without a colon.
// Kept as explicit patterns so a validation library upgrade cannot silently narrow what callers may send.
const DATE = String.raw`((\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\d|3[01])|(0[469]|11)-(0[1-9]|[12]\d|30)|(02)-(0[1-9]|1\d|2[0-8])))`;
const TIME = String.raw`([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?`;
const UTC_ONLY = new RegExp(`^${DATE}T${TIME}(Z)$`);
const WITH_OFFSET = new RegExp(String.raw`^${DATE}T${TIME}(Z|([+-]\d{2}:?\d{2}))$`);

export const isoDateTime = (o: { offset?: boolean } = {}) =>
  z.string().regex(o.offset ? WITH_OFFSET : UTC_ONLY, "Invalid datetime").meta({ format: "date-time" });
