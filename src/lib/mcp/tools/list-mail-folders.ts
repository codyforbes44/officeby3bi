import { defineTool } from "@lovable.dev/mcp-js";
import { folderPath, systemFolderIds, type MailFolder } from "../../mail-folders";
import { fail, ok, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_mail_folders",
  title: "List mail folders",
  description: "List the signed-in user's built-in and custom Mail folders with IDs and full paths.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    const { data, error } = await supabaseForUser(ctx).from("mail_folders").select("id,name,parent_id,parent_system").order("name").limit(500);
    if (error) return fail(error.message);
    const rows = (data ?? []) as MailFolder[];
    return ok({
      folders: [
        ...systemFolderIds.map((id) => ({ id: id as string, name: id as string, path: id as string, system: true })),
        ...rows.map((f) => ({ id: f.id, name: f.name, path: folderPath(f.id, rows), system: false })),
      ],
    });
  },
});
