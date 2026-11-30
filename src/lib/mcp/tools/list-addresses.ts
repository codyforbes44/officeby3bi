import { defineTool } from "@lovable.dev/mcp-js";
import { fail, ok, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_addresses",
  title: "List email addresses",
  description: "List the signed-in user's email addresses and aliases.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    const db = supabaseForUser(ctx);
    const [mbs, als] = await Promise.all([
      db.from("mailboxes").select("id,address,display_name").limit(200),
      db.from("mailbox_aliases").select("id,address,mailbox_id").limit(500),
    ]);
    if (mbs.error) return fail(mbs.error.message);
    if (als.error) return fail(als.error.message);
    return ok({
      addresses: (mbs.data ?? []).map((m) => ({ id: String(m.id), address: String(m.address), display_name: m.display_name == null ? null : String(m.display_name) })),
      aliases: (als.data ?? []).map((a) => ({ id: String(a.id), address: String(a.address), mailbox_id: String(a.mailbox_id) })),
    });
  },
});
