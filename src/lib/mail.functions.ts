import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resendFetch } from "./resend.server";
import { mailFolderDestination, systemFolderIds, folderPath } from "./mail-folders";

const domainRe = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

async function callerIsAdmin(supabase: any, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return data === true;
}

export const addDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ name: z.string().trim().toLowerCase().regex(domainRe).max(253) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { guardUser } = await import("./quota.server");
    try {
      await guardUser(userId, "mail_domain_add", 5, 20);
    } catch {
      throw new Error("You're adding domains very quickly. Please try again later.");
    }
    // Adding a name doesn't prove control of it, so a name another account added but never proved
    // is released here once its hold period has passed; a proven domain is never released.
    const { releaseUnprovenClaim } = await import("./mail-domains.server");
    await releaseUnprovenClaim(data.name, userId);
    const { data: row, error } = await supabase
      .from("domains")
      .insert({ owner_id: userId, name: data.name })
      .select("id,name")
      .single();
    if (error) throw new Error(error.code === "23505" ? "That domain is already added." : error.message);
    try {
      // The provider link and status are recorded server-side; a name the provider already knows
      // is connected only for its recorded owner or an admin.
      const { linkDomain, saveDomainState } = await import("./mail-domains.server");
      const linked = await linkDomain({ ownerId: userId, isAdmin: await callerIsAdmin(supabase, userId), row });
      await saveDomainState(row.id, linked);
    } catch (e) {
      await supabase.from("domains").delete().eq("id", row.id);
      throw e;
    }
    return { id: row.id };
  });

export const verifyDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row } = await supabase.from("domains").select("id,name,owner_id").eq("id", data.id).maybeSingle();
    // Mailbox holders can read a domain they don't own; only its owner may re-check it.
    if (!row || row.owner_id !== userId) throw new Error("Domain not found");
    const { recheckDomain } = await import("./mail-domains.server");
    const d = await recheckDomain({ userId, isAdmin: false, row });
    return { status: d.status };
  });

export const deleteDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row } = await supabase.from("domains").select("id,owner_id").eq("id", data.id).maybeSingle();
    if (!row || row.owner_id !== userId) throw new Error("Domain not found");
    // A proven domain is only unlinked from the app: it stays in the Resend account so other uses aren't
    // broken, and its ownership record stays so nobody else can pick up its verification. A domain
    // that was never proven is released completely, so the name is free again.
    const { unlinkDomain, registryFor } = await import("./mail-domains.server");
    const record = await registryFor(data.id);
    const { error } = await supabase.from("domains").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await unlinkDomain(record);
    return { ok: true };
  });

export const sendEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        mailboxId: z.string().uuid(),
        aliasId: z.string().uuid().optional(),
        to: z.array(z.string().email()).min(1).max(50),
        cc: z.array(z.string().email()).max(50).default([]),
        subject: z.string().max(998),
        text: z.string().max(200000),
        inReplyTo: z.string().max(500).optional(),
        draftId: z.string().uuid().optional(),
        attachments: z
          .array(
            z.object({
              path: z.string().min(1).max(1024),
              filename: z.string().min(1).max(255),
              contentType: z.string().max(255).nullable().optional(),
              size: z.number().int().min(0).max(10 * 1024 * 1024),
            }),
          )
          .max(20)
          .default([]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { sendAsOwner } = await import("./send.server");
    await sendAsOwner(context.supabase, context.userId, data);
    return { ok: true };
  });

const AI_PROMPTS = {
  summarize: "Summarize the following email concisely in 2-4 bullet points:",
  reply: "Write a short, professional reply to the following email. Return only the reply body, no subject line:",
  draft: "Draft a professional email for the following request. Return only the email body, no subject line:",
  insights:
    "Analyze the email below. First write 'KEY DETAILS' followed by short bullet points covering: who it's from and what they want, any dates/deadlines, amounts or numbers, and action items for the recipient (omit categories that don't apply). Then write a line containing only ===REPLY=== followed by a short, friendly, professional suggested reply body (no subject line, no placeholders like [Name] unless unavoidable).",
} as const;

export const aiAssist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ mode: z.enum(["summarize", "reply", "draft", "insights"]), input: z.string().min(1).max(40000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { runAi } = await import("./ai.server");
    const { data: prof } = await context.supabase.from("profiles").select("ai_provider").eq("id", context.userId).maybeSingle();
    const provider = prof?.ai_provider === "muse" ? "muse" : "lovable";
    const text = await runAi(provider, `${AI_PROMPTS[data.mode]}\n\n${data.input}`);
    return { text, provider };
  });

export const setAiProvider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ provider: z.enum(["lovable", "muse"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update({ ai_provider: data.provider }).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Muse mailbox organizer ----------

const organizationFolder = z.union([z.enum(["inbox", "archive", "spam", "trash"]), z.string().uuid()]);
const organizationSuggestion = z.object({
  emailId: z.string().uuid(),
  folder: organizationFolder.nullable().default(null),
  category: z.string().trim().min(1).max(40).nullable().default(null),
  reason: z.string().trim().min(1).max(240),
});

export type OrganizationSuggestion = z.infer<typeof organizationSuggestion> & {
  subject: string;
  fromAddress: string;
  currentFolder: string;
};

function extractJsonArray(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const source = fenced ?? text.slice(text.indexOf("["), text.lastIndexOf("]") + 1);
  if (!source) throw new Error("Meta Muse returned an unreadable organization plan. Try again.");
  try {
    return JSON.parse(source);
  } catch {
    throw new Error("Meta Muse returned an unreadable organization plan. Try again.");
  }
}

export const planMailOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      folder: mailFolderDestination,
      mailboxId: z.string().uuid().optional(),
      ids: z.array(z.string().uuid()).min(1).max(100).optional(),
      offset: z.number().int().min(0).default(0),
      limit: z.number().int().min(1).max(100).default(100),
      mode: z.enum(["cleanup", "categorize", "both"]),
      instructions: z.string().trim().max(1000).default(""),
      provider: z.enum(["muse", "lovable"]).default("muse"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    let query = context.supabase
      .from("emails")
      .select("id,folder,custom_folder_id,from_address,from_name,to_addresses,subject,snippet,created_at,read")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    query = systemFolderIds.some((id) => id === data.folder) ? query.eq("folder", data.folder as typeof systemFolderIds[number]).is("custom_folder_id", null) : query.eq("custom_folder_id", data.folder);
    if (data.mailboxId) query = query.eq("mailbox_id", data.mailboxId);
    query = data.ids ? query.in("id", data.ids) : query.range(data.offset, data.offset + data.limit - 1);
    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    if (!rows?.length) return { suggestions: [] as OrganizationSuggestion[], scanned: 0 };

    const allowMoves = data.mode !== "categorize" && data.folder !== "sent" && data.folder !== "drafts";
    const allowCategories = data.mode !== "cleanup";
    const { data: folders, error: folderError } = await context.supabase.from("mail_folders").select("id,name,parent_id,parent_system");
    if (folderError) throw new Error(folderError.message);
    const allowed = new Set<string>(["inbox", "archive", "spam", "trash", ...(folders ?? []).map((f) => f.id)]);
    const messages = rows.map((row) => ({
      id: row.id,
      folder: row.custom_folder_id ?? row.folder,
      from: row.from_name ? `${row.from_name} <${row.from_address}>` : row.from_address,
      to: row.to_addresses,
      subject: row.subject,
      date: row.created_at,
      read: row.read,
      snippet: (row.snippet ?? "").slice(0, 500),
    }));
    const prompt = `You organize an email mailbox. Return ONLY a JSON array. Each item must be {"emailId":"uuid","folder":"inbox|archive|spam|trash or an existing custom folder UUID" or null,"category":"short reusable category" or null,"reason":"brief reason"}.

Existing custom folders (use their exact IDs; never invent folders): ${JSON.stringify((folders ?? []).map((f) => ({ id: f.id, path: folderPath(f.id, folders ?? []) })))}

Rules:
- Include only messages where a useful change is warranted. Never invent IDs.
- Folder moves allowed: ${allowMoves ? "yes" : "no; folder must be null"}.
- Categories allowed: ${allowCategories ? "yes; use a small consistent set such as Work, Receipts, Newsletters, Personal, Travel" : "no; category must be null"}.
- Do not move legitimate mail to Trash unless the user's instruction clearly requests it.
- Use Spam only for clearly unwanted or deceptive mail.
- Do not suggest the current folder as a destination.
${data.instructions ? `- User instructions: ${data.instructions}` : ""}

Messages:
${JSON.stringify(messages)}`;
    const { runAi } = await import("./ai.server");
    const raw = await runAi(data.provider, prompt);
    const parsed = z.array(organizationSuggestion).max(200).safeParse(extractJsonArray(raw));
    if (!parsed.success) throw new Error("Meta Muse returned an invalid organization plan. Try again.");
    const byId = new Map(rows.map((row) => [row.id, row] as const));
    const suggestions: OrganizationSuggestion[] = [];
    for (const item of parsed.data) {
      const row = byId.get(item.emailId);
      if (!row) continue;
      const folder = allowMoves && item.folder && allowed.has(item.folder) && item.folder !== (row.custom_folder_id ?? row.folder) ? item.folder : null;
      const category = allowCategories ? item.category : null;
      if (!folder && !category) continue;
      suggestions.push({
        ...item,
        folder,
        category,
        subject: row.subject || "(no subject)",
        fromAddress: row.from_address,
        currentFolder: row.custom_folder_id ?? row.folder,
      });
    }
    return { suggestions, scanned: rows.length };
  });

export const applyMailOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ suggestions: z.array(organizationSuggestion).min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const moves = data.suggestions
      .filter((item) => item.folder)
      .map((item) => ({ email_id: item.emailId, folder: item.folder }));
    const categories = data.suggestions
      .filter((item) => item.category)
      .map((item) => ({ email_id: item.emailId, category: item.category }));
    const { data: result, error } = await context.supabase.rpc("apply_mail_organization", {
      _moves: moves,
      _categories: categories,
    });
    if (error) throw new Error(error.message);
    return result as { moved: number; categorized: number };
  });

// ---------- Spam & unsubscribe ----------

function senderPattern(address: string) {
  return address.trim().toLowerCase();
}

/** Moves emails to Spam and blocks their senders. */
export const reportSpam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(200), block: z.boolean().default(true) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase.from("emails").select("id,from_address").in("id", data.ids);
    if (error) throw new Error(error.message);
    await supabase.from("emails").update({ folder: "spam", spam_reason: "reported" }).in("id", data.ids);
    if (data.block) {
      const patterns = [...new Set((rows ?? []).map((r) => senderPattern(r.from_address)).filter(Boolean))];
      if (patterns.length) {
        await supabase.from("sender_rules").delete().in("pattern", patterns).eq("kind", "allow");
        await supabase.from("sender_rules").upsert(patterns.map((p) => ({ owner_id: userId, pattern: p, kind: "block" })), { onConflict: "owner_id,pattern" });
      }
    }
    return { count: rows?.length ?? 0 };
  });

/** Moves emails back to the Inbox and trusts their senders. */
export const notSpam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase.from("emails").select("id,from_address").in("id", data.ids);
    if (error) throw new Error(error.message);
    await supabase.from("emails").update({ folder: "inbox", spam_reason: null }).in("id", data.ids);
    const patterns = [...new Set((rows ?? []).map((r) => senderPattern(r.from_address)).filter(Boolean))];
    if (patterns.length) {
      await supabase.from("sender_rules").delete().in("pattern", patterns).eq("kind", "block");
      await supabase.from("sender_rules").upsert(patterns.map((p) => ({ owner_id: userId, pattern: p, kind: "allow" })), { onConflict: "owner_id,pattern" });
    }
    return { count: rows?.length ?? 0 };
  });

export const emptySpam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data: rows } = await supabase.from("emails").select("id").eq("folder", "spam");
    const ids = (rows ?? []).map((r) => r.id);
    if (!ids.length) return { count: 0 };
    const { data: files } = await supabase.from("email_attachments").select("storage_path").in("email_id", ids);
    if (files?.length) await supabase.storage.from("attachments").remove(files.map((f) => f.storage_path));
    await supabase.from("email_attachments").delete().in("email_id", ids);
    const { error } = await supabase.from("emails").delete().in("id", ids);
    if (error) throw new Error(error.message);
    return { count: ids.length };
  });

/**
 * Unsubscribes from a mailing list using the best method the sender offers:
 * RFC 8058 one-click POST → a web address the user chooses to open. No email is ever sent: the header is
 * written by the sender, so it must not pick a recipient, subject or body for mail from the user's mailbox.
 * Only received mail qualifies, the header is stored by the mail system alone, each sender is acted on once,
 * and requests are limited per user.
 */
export const unsubscribe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ emailId: z.string().uuid() }).strict().parse(d))
  .handler(async ({ data, context }): Promise<{ method: "one_click" | "link"; url?: string }> => {
    const { supabase, userId } = context;
    const { data: e, error } = await supabase
      .from("emails")
      .select("id,folder,from_address,list_id,list_unsubscribe,list_unsubscribe_post,unsubscribed_at")
      .eq("id", data.emailId)
      .maybeSingle();
    if (error || !e) throw new Error("Email not found");
    // Spam is never acted on: its sender details are the least trustworthy, and answering confirms the address is read.
    if (!e.list_unsubscribe || e.folder === "sent" || e.folder === "drafts" || e.folder === "spam") throw new Error("This sender doesn't offer an unsubscribe option.");
    const { planUnsubscribe } = await import("./unsubscribe.server");
    const plan = planUnsubscribe(e);
    if (!plan.oneClick && !plan.link) throw new Error("Couldn't unsubscribe automatically. Use the link inside the email.");
    // A sender is acted on once: a repeat never sends a second request on the user's behalf.
    if (e.unsubscribed_at) {
      if (plan.link) return { method: "link", url: plan.link };
      throw new Error("You've already unsubscribed from this sender.");
    }
    const { guardUser, LimitError } = await import("./quota.server");
    try {
      await guardUser(userId, "mail_unsubscribe", 10, 100);
    } catch (err) {
      throw new Error(err instanceof LimitError && err.kind === "limited" ? "You're unsubscribing very quickly. Try again in a minute." : "Couldn't unsubscribe right now. Please try again.");
    }

    const markDone = async () => {
      const now = new Date().toISOString();
      const q = supabase.from("emails").update({ unsubscribed_at: now });
      await (e.list_id ? q.eq("list_id", e.list_id) : q.eq("from_address", e.from_address));
    };

    let method: "one_click" | null = null;
    if (plan.oneClick) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 10_000);
        const r = await fetch(plan.oneClick, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "List-Unsubscribe=One-Click",
          redirect: "manual",
          signal: ctrl.signal,
        });
        clearTimeout(t);
        if (r.status < 400) method = "one_click";
      } catch {
        console.error("One-click unsubscribe failed");
      }
    }
    if (!method) {
      if (!plan.link) throw new Error("Couldn't unsubscribe automatically. Use the link inside the email.");
      await markDone();
      return { method: "link", url: plan.link };
    }
    await markDone();
    return { method };
  });
