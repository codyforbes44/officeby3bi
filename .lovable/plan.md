# Google sign-up + multiple custom domains

You can already sign up with Google, and the Domains page technically lets you add more than one domain. What's missing is everything that makes several domains easy to use day to day. This plan adds that.

## What you'll get

1. **Welcome step after Google sign-up**
   - New users (Google or email) land on a short "Add your first domain" screen instead of an empty inbox.
   - They can skip it and come back later.

2. **Domains page built for many domains**
   - Domain list on the left with status badges (Verified / Waiting for records), details on the right.
   - "Add another domain" button that's always visible.
   - Each domain shows how many addresses it has.

3. **Sidebar shows every address**
   - Under the folders, a list of your domains with their addresses.
   - Click an address to see only mail sent to or from it; "All inboxes" shows everything.
   - Unread count next to each address.

4. **Sending from the right address**
   - Pick a default "From" address in settings.
   - When replying, the app automatically uses the address the message was sent to.
   - The From dropdown in compose groups addresses by domain.

## Out of scope
- Connecting Gmail/Outlook inboxes (not chosen).
- Changes to how domain records are checked or how mail is received.

## Technical details
- Inbox filter via `?mailbox=<id>` search param on `/mail/$folder`; query key becomes `["emails", folder, mailboxId]`. Unread counts grouped by `mailbox_id`.
- Default From uses existing `profiles.default_mailbox_id` (no migration needed); small settings section on the Domains page writes it.
- Reply picks the mailbox whose address is in the original's `to_addresses`/`cc_addresses`, falling back to default, then first verified.
- Onboarding: new `/_authenticated/welcome` route; index redirect sends users with zero domains there once (flag in localStorage only for "skipped" UI hint, not security).
- Domains page refactor in `domains.tsx` to a two-pane layout; existing addDomain/verify/delete server functions unchanged.
