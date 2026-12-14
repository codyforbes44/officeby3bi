import { z } from "zod";
import { isoDateTime } from "../iso-datetime";
import { obj, uuid, type Tool } from "./types";

const when = isoDateTime({ offset: true });
const repeat = z.enum(["none", "daily", "weekly", "monthly", "yearly"]);
const COLS = "id,calendar_id,title,description,location,start_at,end_at,all_day,guests,rrule,color,booking_id";
const rule = (r: string) => (r === "none" ? null : `FREQ=${r.toUpperCase()}`);
const fields = {
  title: z.string().trim().max(300),
  description: z.string().max(10000),
  location: z.string().max(500),
  all_day: z.boolean(),
  guests: z.array(z.string().email()).max(100),
  repeat,
};
const fieldProps = {
  calendar_id: { type: "string", format: "uuid", description: "Calendar from list_calendars; defaults to the first calendar" },
  title: { type: "string", maxLength: 300 },
  start_at: { type: "string", format: "date-time" },
  end_at: { type: "string", format: "date-time", description: "Must be after start_at" },
  all_day: { type: "boolean" },
  description: { type: "string", maxLength: 10000 },
  location: { type: "string", maxLength: 500 },
  guests: { type: "array", items: { type: "string", format: "email" }, maxItems: 100, description: "Stored on the event; no invitations are emailed" },
  repeat: { type: "string", enum: repeat.options },
};

async function ownCalendar(db: any, ownerId: string, id?: string) {
  let q = db.from("calendars").select("id").eq("owner_id", ownerId);
  q = id ? q.eq("id", id) : q.order("created_at").limit(1);
  const { data, error } = await q.maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error(id ? "Calendar not found" : "This account has no calendar yet. Open Calendar once to create one.");
  return String(data.id);
}

export const CALENDAR_TOOLS: Tool[] = [
  {
    name: "list_calendars",
    description: "List the user's calendars.",
    scope: "full",
    schema: z.object({}),
    inputSchema: obj({}),
    run: async (db, c) => {
      const { data, error } = await db.from("calendars").select("id,name,color,visible").eq("owner_id", c.ownerId).order("created_at");
      if (error) throw new Error(error.message);
      return { calendars: data ?? [] };
    },
  },
  {
    name: "list_events",
    description: "List calendar events overlapping a time range. Repeating events appear once with their repeat rule (rrule).",
    scope: "full",
    schema: z.object({ from: when, to: when, calendar_id: uuid.optional(), limit: z.number().int().min(1).max(500).default(100) }),
    inputSchema: obj({ from: fieldProps.start_at, to: fieldProps.start_at, calendar_id: { type: "string", format: "uuid" }, limit: { type: "integer", minimum: 1, maximum: 500, default: 100 } }, ["from", "to"]),
    run: async (db, c, a) => {
      const from = new Date(a.from).toISOString(), to = new Date(a.to).toISOString();
      let q = db.from("calendar_events").select(COLS).eq("owner_id", c.ownerId).lt("start_at", to).or(`end_at.gt.${from},rrule.not.is.null`).order("start_at").limit(a.limit);
      if (a.calendar_id) q = q.eq("calendar_id", a.calendar_id);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return { events: data ?? [] };
    },
  },
  {
    name: "create_event",
    description: "Create a calendar event.",
    scope: "full",
    schema: z.object({
      calendar_id: uuid.optional(), title: fields.title.min(1), start_at: when, end_at: when,
      all_day: fields.all_day.default(false), description: fields.description.default(""), location: fields.location.default(""),
      guests: fields.guests.default([]), repeat: repeat.default("none"),
    }),
    inputSchema: obj(fieldProps, ["title", "start_at", "end_at"]),
    run: async (db, c, a) => {
      if (new Date(a.start_at) >= new Date(a.end_at)) throw new Error("end_at must be after start_at");
      const calendar_id = await ownCalendar(db, c.ownerId, a.calendar_id);
      const { data, error } = await db.from("calendar_events").insert({
        owner_id: c.ownerId, calendar_id, title: a.title, description: a.description, location: a.location, all_day: a.all_day,
        start_at: new Date(a.start_at).toISOString(), end_at: new Date(a.end_at).toISOString(), guests: a.guests, rrule: rule(a.repeat),
      }).select(COLS).single();
      if (error) throw new Error(error.message);
      return { event: data };
    },
  },
  {
    name: "update_event",
    description: "Change a calendar event. Only the fields you pass are changed; for a repeating event the whole series changes.",
    scope: "full",
    schema: z.object({
      id: uuid, calendar_id: uuid.optional(), title: fields.title.min(1).optional(), start_at: when.optional(), end_at: when.optional(),
      all_day: fields.all_day.optional(), description: fields.description.optional(), location: fields.location.optional(),
      guests: fields.guests.optional(), repeat: repeat.optional(),
    }),
    inputSchema: obj({ id: { type: "string", format: "uuid" }, ...fieldProps }, ["id"]),
    run: async (db, c, a) => {
      const { data: cur, error: readErr } = await db.from("calendar_events").select("id,start_at,end_at").eq("owner_id", c.ownerId).eq("id", a.id).maybeSingle();
      if (readErr) throw new Error(readErr.message);
      if (!cur) throw new Error("Event not found");
      const start = new Date(a.start_at ?? cur.start_at), end = new Date(a.end_at ?? cur.end_at);
      if (start >= end) throw new Error("end_at must be after start_at");
      const patch: Record<string, unknown> = { start_at: start.toISOString(), end_at: end.toISOString(), updated_at: new Date().toISOString() };
      for (const k of ["title", "description", "location", "all_day", "guests"] as const) if (a[k] !== undefined) patch[k] = a[k];
      if (a.repeat !== undefined) patch["rrule"] = rule(a.repeat);
      if (a.calendar_id) patch["calendar_id"] = await ownCalendar(db, c.ownerId, a.calendar_id);
      const { data, error } = await db.from("calendar_events").update(patch).eq("owner_id", c.ownerId).eq("id", a.id).select(COLS).single();
      if (error) throw new Error(error.message);
      return { event: data };
    },
  },
  {
    name: "delete_event",
    description: "Permanently delete a calendar event (the whole series when it repeats). This cannot be undone.",
    scope: "full",
    schema: z.object({ id: uuid }),
    inputSchema: obj({ id: { type: "string", format: "uuid" } }, ["id"]),
    run: async (db, c, a) => {
      const { data, error } = await db.from("calendar_events").delete().eq("owner_id", c.ownerId).eq("id", a.id).select("id");
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error("Event not found");
      return { deleted: true };
    },
  },
];
