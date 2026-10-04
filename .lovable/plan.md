# Spam folder, spam controls and newsletter unsubscribe

## What you'll get

**Spam folder**
- A new **Spam** folder in the menu, with its own unread count.
- Incoming mail is filtered automatically. Suspected spam and anything carrying a virus go to Spam, not the Inbox, and won't trigger alerts or notifications.
- **Report spam** and **Not spam** buttons on an open email and for selected emails.
  - Report spam moves the email to Spam and blocks the sender.
  - Not spam moves it back to the Inbox and trusts the sender, so their future mail always reaches the Inbox.
- Spam emails show a warning banner. Links and images in them stay disabled (email content is already shown with scripts turned off).
- **Empty spam** button, plus automatic clean-up of spam older than 30 days, the same way most mail apps work.

**Blocked and trusted senders**
- A new **Spam & senders** settings page where you can see, add and remove blocked and trusted senders. You can block a single address (spammer@x.com) or a whole domain (@x.com).
- Mail from blocked senders goes straight to Spam. Mail from trusted senders always reaches the Inbox.

**Newsletter unsubscribe (Gmail/Apple Mail style)**
- Emails from mailing lists show an **Unsubscribe** button at the top of the email.
- One click unsubscribes using the method the sender supports, best first:
  1. one-click unsubscribe (the modern standard Gmail and Yahoo require of bulk senders), done silently in the background;
  2. sending the unsubscribe email for you, from the address the newsletter was sent to;
  3. opening the sender's unsubscribe page in a new tab.
- After unsubscribing you can also block the sender, to catch senders who ignore the request.
- A **Subscriptions** list (on the Spam & senders page) shows every newsletter sender, how many emails each has sent and when the latest arrived, and an Unsubscribe button for each. Senders you've already unsubscribed from are marked.

**Admin**
- The admin overview adds counts for spam caught and unsubscribes.

## Limits to know
- Spam detection relies on the spam and virus check the receiving mail service runs on every incoming email, plus your block list. The first step of the build confirms that the check results are passed along with each email. If they aren't, filtering falls back to your blocked senders and a simple built-in check.
- The Unsubscribe button and spam checks only work on emails that arrive after this is built. Older emails won't have the details needed.
- Spam and unsubscribe only apply to your own-domain mail. The Gmail page keeps using Gmail's own spam handling.
- Filtering of new mail only works on the live site, so it starts after you publish.

## Technical details
- Migration: add `spam` to the `mail_folder` enum. Add these columns to `emails`: `spam_reason text`, `list_unsubscribe text`, `list_unsubscribe_post boolean default false`, `list_id text`, `unsubscribed_at timestamptz`. New table `sender_rules` (`owner_id`, `pattern` lowercased address or `@domain`, `kind` 'block'|'allow', `created_at`, unique `(owner_id, pattern)`), with the GRANTs, RLS and owner-only policy in the same migration. A pg_cron job deletes spam older than 30 days (and its attachments' rows).
- Inbound webhook (`/api/public/inbound`): fetch `/emails/receiving/{id}` to get headers. Verify first whether that response includes them. Read `X-SES-Spam-Verdict` / `X-SES-Virus-Verdict` (and `Authentication-Results` SPF/DKIM/DMARC fails as a weaker signal), `List-Unsubscribe`, `List-Unsubscribe-Post`, `List-Id`. Apply rules per owner in this order: allow → inbox; block → spam; virus → spam (attachments not stored); spam verdict FAIL → spam; otherwise inbox. Set `spam_reason`.
- `useLiveMail`: ignore new rows with folder `spam` for toasts and notifications. Unread badge counts stay inbox-only.
- Server functions in `mail.functions.ts` (`requireSupabaseAuth`):
  - `unsubscribe({ emailId })`: re-reads the email under RLS, parses `List-Unsubscribe`. If it's an https URL and `list_unsubscribe_post` is set, it sends a POST with `List-Unsubscribe=One-Click` (RFC 8058) and a 10s timeout, https only, private and loopback hosts rejected. If it's `mailto:`, it sends via Resend from the receiving mailbox. Otherwise it returns the URL for the client to open. Then it sets `unsubscribed_at` on all emails from that list/sender.
  - `reportSpam` / `notSpam` do the folder moves and sender rules in one call.
- UI: Spam added to `FOLDERS` in AppShell. Spam-specific actions and a banner in `mail.$folder.tsx`. New route `/_authenticated/settings/senders` (blocked, trusted, subscriptions grouped by `list_id` or sender) using a mobile-first layout. Admin overview counts added.
- AGENTS.md: record the spam-routing order and the unsubscribe safety rules.
