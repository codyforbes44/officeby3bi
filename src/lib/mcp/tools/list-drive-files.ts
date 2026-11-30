import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fail, ok, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_drive_files",
  title: "List Drive files",
  description: "List files and folders in the signed-in user's Drive (names and details only, not contents), by folder or by name search.",
  inputSchema: {
    parent_id: z.string().uuid().optional().describe("Folder ID to list; omit for the top level."),
    query: z.string().max(200).optional().describe("Search all files by name instead of listing a folder."),
    limit: z.number().int().min(1).max(200).default(50).describe("Maximum items to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ parent_id, query, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    let q = supabaseForUser(ctx).from("drive_items").select("id,name,kind,mime,size,parent_id,updated_at").is("trashed_at", null).order("name").limit(limit);
    if (query) q = q.ilike("name", `%${query.replace(/[%_\\]/g, " ")}%`);
    else q = parent_id ? q.eq("parent_id", parent_id) : q.is("parent_id", null);
    const { data, error } = await q;
    if (error) return fail(error.message);
    return ok({
      items: (data ?? []).map((i) => ({
        id: String(i.id),
        name: String(i.name),
        kind: String(i.kind),
        mime: i.mime == null ? null : String(i.mime),
        size: Number(i.size ?? 0),
        parent_id: i.parent_id == null ? null : String(i.parent_id),
        updated_at: String(i.updated_at),
      })),
    });
  },
});
