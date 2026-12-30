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
- Mail custom folders use owner-scoped `mail_folders` and stable UUID routes; `emails.custom_folder_id` separates filed mail from system Inbox, database triggers enforce same-owner acyclic trees, and deleting a tree returns its messages to Inbox without deleting mail.
- Page-specific titles, descriptions and social metadata belong to leaf route heads; the root provides only sitewide defaults so pages cannot inherit generic previews. Homepage share video uses a CDN asset pointer and retains its still fallback without page autoplay for client compatibility.
- Sitemap static URLs derive from required per-route `staticData.sitemap` decisions via `src/lib/sitemap.ts`; private subtrees and guest-specific links stay excluded so new routes cannot leak into search by default.
- Official parent identity, contact channels and Organization schema are centralized in `src/lib/brand.ts`; support delivery uses these constants without changing user-owned mailboxes or booking senders.
- The public /install page uses a browser-aware install control with platform instructions when no native prompt is available; keep manifest-only installability without an app-shell service worker so previews and updates remain uncached.
- Mail sending, domain management, and inbound fetches go through Resend via the connector gateway (`src/lib/resend.server.ts`); Lovable Emails can't receive mail or manage per-user domains.
- Inbound mail arrives at `/api/public/inbound` (Svix-signed Resend `email.received` webhook, `RESEND_WEBHOOK_SECRET`) and is routed to the owner of the matching `mailboxes.address`.
- Mailbox reads/updates happen client-side through RLS-scoped tables; anything needing secrets (send, domains, AI) is a `requireSupabaseAuth` server function in `src/lib/mail.functions.ts`.
- Email HTML is rendered only inside a script-less sandboxed iframe to isolate untrusted content.

- Layout is mobile-first: base classes target phones, `md:` adds the two-pane list/reader, `lg:` adds the persistent sidebar (Sheet drawer below lg); open email/domain lives in the URL search (`?id=`, `?d=`) so phone back navigation works.
- Per-user Gmail uses the google_mail App User Connector; reads, trash, and user-approved Muse organization run in `src/lib/gmail.functions.ts`, while the encrypted connection key stays in service-role-only `app_user_connections`.
- Attachments live in the private `attachments` storage bucket under `{owner_id}/...` with rows in `email_attachments`; outgoing files upload client-side and the send server fn reads them with the user's session, inbound files are copied from Resend by the webhook — keeps files owner-scoped by storage RLS.
- Domains with status `verified` or `partially_verified` can send (partial = only the incoming-mail record is missing); "Check records" only asks Resend to re-verify when not already verified, since a re-check flips status to pending.
- `emails.alias_id` records the alias a message was sent from or delivered through (set by sendEmail and the inbound webhook); the reader shows it plus a per-contact history so conversations through aliases stay traceable.
- `/` remains public SSR marketing except on the five exact product hosts mapped by `src/lib/entry-routing.ts`; product entry destinations are allowlisted through /auth and sessionStorage for OAuth, while domain onboarding and installed app start_url remain unchanged.
- Admin features live in `src/lib/admin.functions.ts`: each server fn checks `has_role(admin)` with the caller's session before loading the service-role client; the `/admin` page and menu link are UI only — the server check is the security boundary.
- AI helpers route through `src/lib/ai.server.ts`; `profiles.ai_provider` picks the Lovable AI Gateway (default) or Meta Muse (`MUSE_API_KEY`), and provider errors surface to the user without silently switching engines.
- Mailbox organization (Meta Muse by default; 3ʙɪ AI only when the user explicitly picks it after a Muse error) analyzes only message metadata/snippets, returns a reviewable plan, and applies only user-selected changes; Sent and Drafts may be categorized but never moved.
- 3ʙɪ Calendar lives in the same app: only `calendar.3bi.io` redirects `/` to `/calendar`; owner pages are under `_authenticated/calendar.*`, public booking pages are `/book/$page[/$type]` and `/booking/$token`.

- 3ʙɪ Drive lives in the same app: only `drive.3bi.io` redirects `/` to `/drive`. Booking, Drive, spam and MCP rules live in `src/lib/AGENTS.md`.
- Public marketing pages share `src/components/landing/` (SiteHeader with bottom-sheet menu below md, SiteFooter, ProductMock, ProductPage) and read the product list from `products.ts`; product pages live at `/products/*` so they never collide with in-app routes like `/calendar` and `/drive`.
- The homepage suite overview lives in `HomeSuite.tsx` and derives its tabs and benefits from `products.ts`; this keeps product positioning consistent while preserving domain onboarding in the index route.

- Every public, guest-facing, and authenticated page uses the Electric Cyan system with Space Grotesk/DM Sans; secure tools use the scoped workspace treatment while external content previews remain isolated.
- Ʒʙɪ parent-brand pages (/solutions, /services, /projects, /team, /durant, /get-started) read tools, services and the team roster from `src/components/landing/parent.ts` and share `ParentShell`; service detail URLs are appended to the sitemap from that list because `$slug` routes are not auto-included.
- Public form submissions are saved to `leads` (admin-only RLS) before any delivery step; inbox archive and the Resend alert are best effort and the outcome is recorded on the lead, so inquiries are never lost when email fails.
- Light mode is signed-in only: the authenticated layout toggles `html.app-light` (removed on unmount) from `profiles.theme`, so public pages and portals outside the workspace always stay dark.
- Readability roles live in shared CSS theme tokens; email iframe brightness is applied outside its sandbox so authored white backgrounds soften in dark mode without altering untrusted message HTML or isolation.
- The public header menu, phone menu and footer read their links from `src/components/landing/nav.ts` (rendered through `NavLink`), so every device shows the same destinations in the same order.
