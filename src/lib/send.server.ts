import { resendFetch } from "./resend.server";
import { canSendFrom } from "./mail-domains.server";

export type SendInput = {
  mailboxId: string;
  aliasId?: string | undefined;
  to: string[];
  cc: string[];
  subject: string;
  text: string;
  inReplyTo?: string | undefined;
  draftId?: string | undefined;
  attachments: { path: string; filename: string; contentType?: string | null | undefined; size: number }[];
};

/**
 * Shared send path for the app (user-session client) and the MCP server (service client).
 * Every query filters by owner_id so it stays owner-scoped even when RLS is bypassed.
 * Whether an address may send is decided by the server-only domain registry, never by the
 * `domains` row, which its owner can edit.
 */
export async function sendAsOwner(supabase: any, userId: string, data: SendInput) {
  const { data: mb } = await supabase
    .from("mailboxes")
    .select("id,address,display_name,domain_id")
    .eq("id", data.mailboxId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (!mb) throw new Error("Choose an address to send from.");
  if (!(await canSendFrom(mb.domain_id, mb.address))) throw new Error("This domain isn't verified yet.");
  let fromAddress = mb.address as string;
  if (data.aliasId) {
    const { data: al } = await supabase
      .from("mailbox_aliases")
      .select("address,mailbox_id,domain_id")
      .eq("id", data.aliasId)
      .eq("owner_id", userId)
      .maybeSingle();
    if (!al || al.mailbox_id !== mb.id) throw new Error("That alias doesn't belong to this address.");
    if (!(await canSendFrom(al.domain_id, al.address))) throw new Error("The alias's domain isn't verified yet.");
    fromAddress = al.address;
  }
  const from = mb.display_name ? `${mb.display_name} <${fromAddress}>` : fromAddress;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<div style="font-family:sans-serif;white-space:pre-wrap">${esc(data.text)}</div>`;
  const total = data.attachments.reduce((n, a) => n + a.size, 0);
  if (total > 10 * 1024 * 1024) throw new Error("Attachments can be 10 MB in total at most.");
  const files: { filename: string; content: string; content_type?: string }[] = [];
  for (const a of data.attachments) {
    if (!a.path.startsWith(`${userId}/`)) throw new Error("Attachment not found.");
    const { data: blob, error } = await supabase.storage.from("attachments").download(a.path);
    if (error || !blob) throw new Error(`Couldn't read attachment ${a.filename}.`);
    const buf = Buffer.from(await blob.arrayBuffer());
    files.push({ filename: a.filename, content: buf.toString("base64"), ...(a.contentType ? { content_type: a.contentType } : {}) });
  }
  const sent = await resendFetch<{ id: string }>("/emails", {
    method: "POST",
    body: JSON.stringify({
      from,
      to: data.to,
      cc: data.cc.length ? data.cc : undefined,
      subject: data.subject || "(no subject)",
      text: data.text,
      html,
      headers: data.inReplyTo ? { "In-Reply-To": data.inReplyTo, References: data.inReplyTo } : undefined,
      attachments: files.length ? files : undefined,
    }),
  });
  const { data: row } = await supabase
    .from("emails")
    .insert({
      owner_id: userId,
      mailbox_id: mb.id,
      folder: "sent",
      from_address: fromAddress,
      from_name: mb.display_name,
      to_addresses: data.to,
      cc_addresses: data.cc,
      subject: data.subject || "(no subject)",
      text_body: data.text,
      html,
      snippet: data.text.slice(0, 160),
      read: true,
      message_id: sent.id,
      in_reply_to: data.inReplyTo ?? null,
      alias_id: data.aliasId ?? null,
    })
    .select("id")
    .single();
  if (row && data.attachments.length) {
    await supabase.from("email_attachments").insert(
      data.attachments.map((a) => ({
        email_id: row.id,
        owner_id: userId,
        filename: a.filename,
        content_type: a.contentType ?? null,
        size: a.size,
        storage_path: a.path,
      })),
    );
  }
  if (data.draftId) await supabase.from("emails").delete().eq("id", data.draftId).eq("owner_id", userId);
  return { ok: true as const, id: (row?.id as string) ?? null };
}
