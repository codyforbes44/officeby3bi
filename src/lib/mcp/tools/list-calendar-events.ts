import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { isoDateTime } from "../../iso-datetime";
import { fail, ok, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_calendar_events",
  title: "List calendar events",
  description: "List the signed-in user's calendar events that start in a time range. Repeating events are returned once with their repeat rule.",
  inputSchema: {
    from: isoDateTime().describe("Start of the range (ISO 8601)."),
    to: isoDateTime().describe("End of the range (ISO 8601)."),
    limit: z.number().int().min(1).max(200).default(50).describe("Maximum events to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ from, to, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    const { data, error } = await supabaseForUser(ctx)
      .from("calendar_events")
      .select("id,title,description,location,start_at,end_at,all_day,guests,rrule")
      .or(`and(start_at.gte.${from},start_at.lt.${to}),rrule.not.is.null`)
      .order("start_at")
      .limit(limit);
    if (error) return fail(error.message);
    return ok({
      events: (data ?? []).map((e) => ({
        id: String(e.id),
        title: String(e.title ?? ""),
        description: String(e.description ?? ""),
        location: String(e.location ?? ""),
        start_at: String(e.start_at),
        end_at: String(e.end_at),
        all_day: Boolean(e.all_day),
        guests: ((e.guests ?? []) as unknown[]).map(String),
        repeat_rule: e.rrule == null ? null : String(e.rrule),
      })),
    });
  },
});
