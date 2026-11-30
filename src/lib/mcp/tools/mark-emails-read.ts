import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fail, ok, supabaseForUser } from "../supabase";

export default defineTool({
  name: "mark_emails_read",
  title: "Mark emails read or unread",
  description: "Set the read state on up to 100 of the signed-in user's emails.",
  inputSchema: {
    ids: z.array(z.string().uuid()).min(1).max(100).describe("Email IDs from list_emails."),
    read: z.boolean().default(true).describe("true to mark read, false to mark unread."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ ids, read }, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    const { data, error } = await supabaseForUser(ctx).from("emails").update({ read }).in("id", ids).select("id");
    if (error) return fail(error.message);
    return ok({ updated: (data ?? []).length });
  },
});
