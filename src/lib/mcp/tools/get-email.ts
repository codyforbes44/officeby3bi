import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fail, ok, supabaseForUser } from "../supabase";

const strip = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>|<\/p>|<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export default defineTool({
  name: "get_email",
  title: "Read an email",
  description: "Open one of the signed-in user's emails: headers, plain-text body and attachment names.",
  inputSchema: { id: z.string().uuid().describe("Email ID from list_emails.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id }, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    const db = supabaseForUser(ctx);
    const { data: e, error } = await db
      .from("emails")
      .select("id,folder,from_address,from_name,to_addresses,cc_addresses,subject,text_body,html,read,created_at")
      .eq("id", id)
      .maybeSingle();
    if (error) return fail(error.message);
    if (!e) return fail("Email not found");
    const { data: atts } = await db.from("email_attachments").select("filename,content_type,size").eq("email_id", id).limit(100);
    return ok({
      email: {
        id: String(e.id),
        folder: String(e.folder),
        from_address: String(e.from_address ?? ""),
        from_name: e.from_name == null ? null : String(e.from_name),
        to_addresses: ((e.to_addresses ?? []) as unknown[]).map(String),
        cc_addresses: ((e.cc_addresses ?? []) as unknown[]).map(String),
        subject: String(e.subject ?? ""),
        body: String(e.text_body || (e.html ? strip(String(e.html)) : "")).slice(0, 100000),
        read: Boolean(e.read),
        created_at: String(e.created_at),
        attachments: (atts ?? []).map((a) => ({ filename: String(a.filename), content_type: String(a.content_type ?? ""), size: Number(a.size ?? 0) })),
      },
    });
  },
});
