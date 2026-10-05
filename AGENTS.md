<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Mail sending, domain management, and inbound fetches go through Resend via the connector gateway (`src/lib/resend.server.ts`); Lovable Emails can't receive mail or manage per-user domains.
- Inbound mail arrives at `/api/public/inbound` (Svix-signed Resend `email.received` webhook, `RESEND_WEBHOOK_SECRET`) and is routed to the owner of the matching `mailboxes.address`.
- Mailbox reads/updates happen client-side through RLS-scoped tables; anything needing secrets (send, domains, AI) is a `requireSupabaseAuth` server function in `src/lib/mail.functions.ts`.
- Email HTML is rendered only inside a script-less sandboxed iframe to isolate untrusted content.

- Layout is mobile-first: base classes target phones, `md:` adds the two-pane list/reader, `lg:` adds the persistent sidebar (Sheet drawer below lg); open email/domain lives in the URL search (`?id=`, `?d=`) so phone back navigation works.
- Per-user Gmail uses the google_mail App User Connector; reads, trash, and user-approved Muse organization run in `src/lib/gmail.functions.ts`, while the encrypted connection key stays in service-role-only `app_user_connections`.
- Attachments live in the private `attachments` storage bucket under `{owner_id}/...` with rows in `email_attachments`; outgoing files upload client-side and the send server fn reads them with the user's session, inbound files are copied from Resend by the webhook — keeps files owner-scoped by storage RLS.
- Domains with status `verified` or `partially_verified` can send (partial = only the incoming-mail record is missing); "Check records" only asks Resend to re-verify when not already verified, since a re-check flips status to pending.
- `emails.alias_id` records the alias a message was sent from or delivered through (set by sendEmail and the inbound webhook); the reader shows it plus a per-contact history so conversations through aliases stay traceable.
- `/` is a public SSR marketing page (no redirect); its domain field stores a pending domain in localStorage and routes through /auth to /welcome, so onboarding survives the Google OAuth round-trip. Installed app start_url stays /mail/inbox.
- Admin features live in `src/lib/admin.functions.ts`: each server fn checks `has_role(admin)` with the caller's session before loading the service-role client; the `/admin` page and menu link are UI only — the server check is the security boundary.
- Inbound spam routing order per owner: trusted sender > blocked sender (`sender_rules`) > SES virus verdict > SES spam verdict > DMARC/SPF+DKIM fail > inbox; spam never triggers alerts. Unsubscribe (`unsubscribe` server fn) prefers RFC 8058 one-click POST (https, public hosts only, 10s timeout, no redirects) > mailto via Resend from the receiving mailbox > returning the URL for the user to open.
- The public MCP server (`/api/public/mcp`, JSON-RPC over Streamable HTTP) authenticates with per-user personal access keys stored only as SHA-256 hashes in `api_keys`, with read/send/organize scopes; tools run with the service client, so every query in `src/lib/mcp.server.ts` must filter by the key's owner_id. Sending is shared via `src/lib/send.server.ts` so the app and MCP enforce the same rules.
- AI helpers route through `src/lib/ai.server.ts`; `profiles.ai_provider` picks the Lovable AI Gateway (default) or Meta Muse (`MUSE_API_KEY`), and provider errors surface to the user without silently switching engines.
- Mailbox organization (Meta Muse by default; 3ʙɪ AI only when the user explicitly picks it after a Muse error) analyzes only message metadata/snippets, returns a reviewable plan, and applies only user-selected changes; Sent and Drafts may be categorized but never moved.
- 3ʙɪ Calendar lives in the same app: `calendar.*` hosts redirect `/` to `/calendar` (isomorphic host check in `src/routes/index.tsx`); owner pages are under `_authenticated/calendar.*`, public booking pages are `/book/$page[/$type]` and `/booking/$token`.
- Public booking server fns (`src/lib/booking.functions.ts`) use the service client but return only page/type public fields and open start times — never event details; bookings are created/rescheduled only through the service-role-only `create_booking` RPC, which locks the page row to prevent double booking. Guests manage bookings with a random token stored only as a SHA-256 hash.
- Booking emails send from the booking page's linked mailbox via `src/lib/booking.server.ts` (domain must be sendable) with .ics invites; owner notices are inserted into the owner's inbox. Day-before reminders run from an hourly pg_cron → `/api/public/booking-reminders`, authenticated by a token in service-role-only `internal_job_tokens`.
- 3ʙɪ Drive lives in the same app: `drive.*` hosts redirect `/` to `/drive`; files are `drive_items` rows (folders nest via parent_id, one owner per tree) with bytes in the private `drive` bucket at `{owner_id}/{item_id}`. Access is decided by security-definer `drive_can_access` (owner, or a `drive_shares` row on the item or any ancestor) used by both table and storage RLS; a trigger pins owner/kind/storage_path and validates moves. Create the row before uploading and delete storage before the row, since storage policies look up the row.
- Drive uploads go client-side via TUS (resumable) and ZIP downloads are built in the browser (fflate) to keep large files off the server. Public links (`/s/$token`) store only a SHA-256 token hash and PBKDF2 password hash; `openPublicLink` returns only the linked item and its subtree via short-lived signed URLs. Trash older than 30 days is purged by daily pg_cron → `/api/public/drive-purge` (token in `internal_job_tokens`).
