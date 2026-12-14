import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { isoDateTime } from "../../iso-datetime";
import { systemFolderIds } from "../../mail-folders";
import { fail, ok, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_emails",
  title: "List emails",
  description: "List the signed-in user's emails in a folder, newest first, optionally filtered by unread state or a search term.",
  inputSchema: {
    folder: z.string().max(40).default("inbox").describe("inbox, sent, drafts, archive, spam, trash, or a custom folder ID from list_mail_folders."),
    query: z.string().max(200).optional().describe("Matches subject, sender and snippet."),
    unread_only: z.boolean().default(false).describe("Only unread emails."),
    limit: z.number().int().min(1).max(100).default(25).describe("Maximum emails to return."),
    before: isoDateTime().optional().describe("Pagination: only emails created before this time."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ folder, query, unread_only, limit, before }, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    const system = systemFolderIds.some((id) => id === folder);
    if (!system && !z.string().uuid().safeParse(folder).success) return fail("Unknown folder; use a built-in name or an ID from list_mail_folders.");
    let q = supabaseForUser(ctx)
      .from("emails")
      .select("id,folder,custom_folder_id,from_address,from_name,to_addresses,subject,snippet,read,starred,created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    q = system ? q.eq("folder", folder).is("custom_folder_id", null) : q.eq("custom_folder_id", folder);
    if (unread_only) q = q.eq("read", false);
    if (before) q = q.lt("created_at", before);
    if (query) {
      const s = query.replace(/[%,()"\\]/g, " ");
      q = q.or(`subject.ilike.%${s}%,from_address.ilike.%${s}%,snippet.ilike.%${s}%`);
    }
    const { data, error } = await q;
    if (error) return fail(error.message);
    return ok({
      emails: (data ?? []).map((e) => ({
        id: String(e.id),
        folder: String(e.folder),
        custom_folder_id: e.custom_folder_id == null ? null : String(e.custom_folder_id),
        from_address: String(e.from_address ?? ""),
        from_name: e.from_name == null ? null : String(e.from_name),
        to_addresses: ((e.to_addresses ?? []) as unknown[]).map(String),
        subject: String(e.subject ?? ""),
        snippet: String(e.snippet ?? ""),
        read: Boolean(e.read),
        starred: Boolean(e.starred),
        created_at: String(e.created_at),
      })),
    });
  },
});
