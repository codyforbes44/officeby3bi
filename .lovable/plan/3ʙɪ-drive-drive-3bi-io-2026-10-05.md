# 3ʙɪ Drive (drive.3bi.io)

Same app and account as 3ʙɪ Mail and Calendar. `drive.*` hosts open straight to Drive.

## What users get
- **My Drive**: folders inside folders, upload files and whole folders (drag and drop, progress bar, resumable for big files), new folder, rename, move, copy, download (folders download as a ZIP), star, and trash with restore and empty trash (items are deleted automatically after 30 days).
- **Views**: My Drive, Shared with me, Recent, Starred, Trash. Grid or list, sort by name, date, or size, search, path breadcrumbs, multi-select actions. Storage used is shown in the side panel. There's no limit on total storage, only the per-file limit.
- **Previews**: images, video, audio, PDFs, text and code, and Word, Excel, and PowerPoint files (opened in a viewer with a temporary signed link), plus a details panel.
- **Sharing**: share a file or folder with other 3ʙɪ users as Viewer or Editor. Public links have optional expiry, password, and a download on/off switch, and you can turn a link off at any time. Public link pages work for people who aren't signed in.
- **Mail link-up**: "Attach from Drive" when composing an email, and "Save to Drive" on attachments you receive.
- Phone-first layout that matches the existing look. A Drive link in the app menu and a Drive section on the marketing site.

## Getting it live
Connect `drive.3bi.io` under Domains and add its DNS record at GoDaddy, then publish.

## Technical details
- Tables: `drive_items` (id, owner_id, parent_id, kind file|folder, name, mime, size, storage_path, starred, trashed_at, timestamps), `drive_shares` (item_id, user_id, role viewer|editor), `drive_links` (item_id, token_hash, password_hash, expires_at, allow_download, revoked_at). GRANTs + RLS: owner has full access, and shared users can read or edit through a security-definer `drive_can_access(item, role)` that walks up parent folders.
- A private `drive` bucket stores files at `{owner_id}/{item_id}`. Storage RLS uses `drive_can_access`. The project upload limit goes up to 5GB, and uploads use TUS for large files.
- Server functions in `src/lib/drive.functions.ts`: share by email (looks up the profile), create and revoke links, ZIP download, copy, save attachment to Drive, attach Drive file to email (copied into `attachments`). Public link page at `/s/$token` uses service-role server functions that check the token hash, expiry, and password, and return only that item (and its children) through short-lived signed URLs.
- Daily pg_cron job purges trash older than 30 days, using the existing internal job token.
- Routes are under `_authenticated/drive.*`. Host check in `src/routes/index.tsx` sends `drive.*` to `/drive`. Office previews use the Microsoft Office online viewer with a signed URL.
- Update AGENTS.md with Drive rules, then do a Playwright end-to-end check: upload, folder, share, public link, preview, trash/restore, attach to email.
