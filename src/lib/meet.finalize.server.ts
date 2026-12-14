/**
 * Meets finalization: summarizes the transcript with AI and emails the notes to
 * the host from their own verified domain. Called when a meeting ends (host
 * button or LiveKit webhook room_finished).
 */
import { runAi, type AiProvider } from "./ai.server";
import { resendFetch } from "./resend.server";
import { canSendFrom } from "./mail-domains.server";
import { admin } from "./meet.server";

export async function finalizeMeeting(meetingId: string): Promise<{ summarized: boolean }> {
  const db = await admin();
  const { data: meeting } = await db.from("meetings").select("id,owner_id,title,code").eq("id", meetingId).maybeSingle();
  if (!meeting) return { summarized: false };
  await db.from("meeting_participants").update({ status: "left" }).eq("meeting_id", meetingId).eq("status", "admitted");
  const { data: t } = await db.from("meeting_transcripts").select("id,segments,summary").eq("meeting_id", meetingId).maybeSingle();
  let summary = t?.summary ?? null;
  const segments = (t?.segments as { speaker: string; text: string; at?: string }[] | null) ?? [];
  if (!summary && segments.length) {
    const { data: profile } = await db.from("profiles").select("ai_provider").eq("id", meeting.owner_id).maybeSingle();
    const provider = (profile?.ai_provider as AiProvider) ?? "lovable";
    const text = segments.map((s) => `${s.speaker}: ${s.text}`).join("\n");
    try {
      summary = await runAi(
        provider,
        `A meeting called "${meeting.title}" just ended. Here is the transcript:\n\n${text.slice(0, 12000)}\n\nWrite meeting notes as: a short summary (2-3 sentences), then decisions, then action items with owners if any. Plain text, no markdown headings.`,
      );
    } catch (e) {
      console.error("Meets summary failed:", e instanceof Error ? e.message : e);
    }
  }
  if (t) {
    await db.from("meeting_transcripts").update({ summary }).eq("id", t.id);
  } else {
    await db.from("meeting_transcripts").insert({ meeting_id: meetingId, owner_id: meeting.owner_id, summary });
  }

  // Email notes to the owner's addresses from their own verified domain.
  const { data: mailboxes } = await db
    .from("mailboxes").select("id,address,display_name,owner_id,domain_id")
    .eq("owner_id", meeting.owner_id).limit(20);
  let from: NonNullable<typeof mailboxes>[number] | undefined;
  for (const m of mailboxes ?? []) {
    if (await canSendFrom(m.domain_id, m.address)) { from = m; break; }
  }
  if (!from) return { summarized: Boolean(summary) };
  const lines = [
    `Notes for "${meeting.title}" — ${new Date().toLocaleString("en-US")}`,
    "",
    summary ?? "No captions were captured during this meeting, so there's nothing to summarize yet.",
  ];
  await resendFetch<{ id: string }>("/emails", {
    method: "POST",
    body: JSON.stringify({
      from: `${from.display_name || "3ʙɪ"} <${from.address}>`,
      to: [from.address],
      subject: `Meeting notes: ${meeting.title}`,
      text: lines.join("\n"),
    }),
  });
  await db.from("emails").insert({
    owner_id: meeting.owner_id, mailbox_id: from.id, folder: "sent", from_address: from.address, from_name: from.display_name,
    to_addresses: [from.address], subject: `Meeting notes: ${meeting.title}`, text_body: lines.join("\n"),
    snippet: lines[2]?.slice(0, 160) ?? "", read: true,
  });
  return { summarized: Boolean(summary) };
}
