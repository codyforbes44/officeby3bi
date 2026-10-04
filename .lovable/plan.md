# End-to-end mail verification + attachments

## What I found
- Sending, drafts, reply, forward and folders (Inbox, Drafts, Sent, Archive, Trash) are built but were never tested live with a real signed-in account.
- **Attachments do not exist yet** — you can't attach files when writing, and attachments on incoming mail are dropped. This must be built before it can be verified.
- None of your domains have been added inside 3ʙɪ Mail yet, so there are no addresses to send from.

## Step 1 — Set up test addresses (signed in as you)
- Add inbox.bookme.bet, 3bi.io and jessicasnow.me in Domains & addresses (they're already verified in Resend).
- Create one address on each, plus one alias.

## Step 2 — Build attachments
- Writing a message: "Attach" button (paperclip), file chips with size and remove, 10 MB total limit, works on phones (camera/photos picker).
- Sending: files go out with the email; also kept on Sent copy.
- Incoming: attachments on received mail are saved and listed under the email with download buttons.
- Forwarding keeps the original attachments; replies don't (standard behavior).
- Drafts keep their attachments.

## Step 3 — Live test checklist (real emails)
For each address:
1. New email from it to another of your addresses → appears in sender's Sent with Delivered badge, and in recipient's Inbox under the right address.
2. Send from the alias → recipient sees alias as sender.
3. Save a draft, reopen, send → leaves Drafts, lands in Sent.
4. Reply and forward (with attachment) → correct From, quoted text, attachment arrives and downloads.
5. Archive, Trash, restore, delete → each moves to the correct folder and per-address unread counts update.
6. Repeat key steps at phone size.

## Step 4 — Report
A pass/fail table per address and feature, fixes for anything broken, then a reminder to publish.

## Technical details
- New private storage bucket `attachments` (path `{owner_id}/{email_id}/{file}`), RLS by owner folder; new `email_attachments` table (email_id, owner_id, filename, content_type, size, storage_path) with GRANTs + owner RLS.
- Client uploads to storage, passes paths to `sendEmail`; server reads files with the user's session and sends base64 `attachments` to Resend `/emails`.
- Inbound webhook: fetch attachments via Resend received-email attachments API, store in bucket, insert rows.
- Downloads via short-lived signed URLs.
- Testing via Playwright with a minted session; Resend logs checked for each send.
