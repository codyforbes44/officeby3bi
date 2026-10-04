# 3ʙɪ Mail — rebuild from codyforbes44/mail

Rebuild your repo's mail app here: same screens (sidebar, email list, reading pane, compose window, bulk actions) and AI helpers. Instead of importing Gmail, people add their own email domain and send and receive real mail at addresses like you@yourdomain.com.

## What you'll get

1. **Sign in** with email/password and Google.
2. **Mailbox**: Inbox, Sent, Drafts, Archive, Trash, plus search, read/unread, select many, archive, trash, and delete forever. Matches your repo's layout.
3. **Compose**: To / Cc / Subject / body, save drafts, reply, and forward.
4. **AI helpers** (from your repo): summarize an email, suggest a reply, and draft an email from a prompt.
5. **Domains page**:
   - Add a domain, like `acme.com`.
   - The app shows the exact records to add at your domain provider: sending records (SPF, DKIM) and an incoming-mail record (MX).
   - A "Check records" button shows when each record is verified.
   - Create addresses on that domain (for example `cody@acme.com`) and choose which one you send from.
6. **Receiving**: mail sent to any address on a verified domain lands in the right person's Inbox automatically.

## Something to know first

Lovable's built-in email can send from one domain per project, but it can't receive mail or let users add their own domains. To do full send and receive on any domain, this plan uses **Resend**, a mail service that handles domains, sending, and incoming mail. You'll need a free Resend account and API key. I'll ask for the key securely once the app is ready for it.

Heads-up: if your domain already gets mail somewhere else (like Google Workspace), changing its incoming-mail record will move that mail here. A subdomain such as `mail.acme.com` avoids that.

## Technical details

- **Lovable Cloud** for login, the database, and server functions. This replaces Firebase and Firestore.
- Tables: `profiles`, `user_roles` (separate table for roles), `domains` (owner, name, provider domain id, status, DNS records json), `mailboxes` (address, domain, owner), `emails` (owner, mailbox, folder enum inbox/sent/drafts/archive/trash, from/to/cc, subject, html/text, snippet, read, message_id, thread refs, created_at). Each table gets row-level security limited to the owner, plus the required access grants.
- Server functions call the Resend API for domain create/verify/records, the domain list, and sending, using `RESEND_API_KEY` read only on the server.
- Incoming mail: a public webhook at `/api/public/inbound` checks the Resend signature (`RESEND_WEBHOOK_SECRET`), matches the recipient address to a mailbox, and saves the message to that owner's Inbox. The email body is cleaned before it's shown.
- AI: Lovable AI Gateway, called from server functions. This replaces the Gemini key that was in the browser.
- Routes: `/auth`, `/_authenticated/mail/$folder`, `/_authenticated/mail/$folder/$id`, `/_authenticated/domains`. `/` redirects to the inbox.
- UI ported from your repo's components into TanStack routes, with a distinct dark mail theme and semantic color tokens.
- Not ported: Gmail import, and the web-search and maps features from your repo. I can add them later if you want.
