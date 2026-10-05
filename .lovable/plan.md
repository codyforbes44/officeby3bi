# Move desiree@magnoliamaids.pro to Desiree's account

Desiree's account (dezifab26@gmail.com) already exists and is confirmed. The address desiree@magnoliamaids.pro exists on your verified magnoliamaids.pro domain, but it's currently in your account.

## What changes
1. desiree@magnoliamaids.pro moves to Desiree's account. She'll see it in her sidebar, read its mail, and send and reply from it.
2. Mail already received at that address moves with it, including attachments.
3. New mail sent to that address goes to her inbox.
4. You keep the magnoliamaids.pro domain and hello@magnoliamaids.pro. desiree@ won't show in your sidebar anymore.
5. Desiree signs in with Google as dezifab26@gmail.com. She can also set a password and sign in as desiree@magnoliamaids.pro.

## Checks
- Sign in as Desiree and confirm she sees the address in her sidebar and her inbox.
- Make sure she can send from it, even though you own the domain. If she can't, update sending so it accepts an address she owns on a verified domain.

## Technical details
- One-time data update: set `mailboxes.owner_id` to her id for that mailbox. If it's her only mailbox, set `profiles.default_mailbox_id` for her. Clear it from yours if it points there.
- Move `emails` rows where `mailbox_id` = that mailbox to her `owner_id`, along with their `email_attachments` and category assignments. Copy attachment objects from the old `{owner}/...` storage paths to her own folder and update `storage_path`. Storage access only works within each person's own folder.
- `domains` stays owned by you, so her mailbox join to `domains` will come back empty under access rules. Fix this by deciding the address's domain status in the server functions, which run with full access, or by adding a narrow read rule. The read rule lets a mailbox owner read the name and status of that mailbox's domain.
- Inbound webhook routes by `mailboxes.address` → owner, so it needs no change.
