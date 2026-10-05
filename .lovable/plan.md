# Replace homepage "The real product" images with new OG images

## What changes

The "The real product — Built for phone and computer." section on the homepage (src/routes/index.tsx, ~line 119) still shows the old lime-era screenshots imported from `src/assets/*-showcase.*`. It will instead show the new Electric Cyan product previews that were generated as the share images.

## How

1. In `src/routes/index.tsx`, replace the five showcase imports (`mail-showcase.jpg`, `calendar-showcase.jpg`, `drive-showcase.jpg`, `meet-showcase.jpg`, `maps-showcase.jpg`) with the new images from `public/`:
   - Mail → `/og-mail.jpg`
   - Calendar → `/og-calendar.jpg`
   - Drive → `/og-drive.jpg`
   - Meets → `/og-meet.jpg`
   - Maps → `/og-maps.jpg`
   - Reference them as public URLs (`src="/og-mail.jpg"` style) instead of bundled imports, so they resolve from `public/` without copying files into `src/assets`.
2. Keep the existing layout, links, alt text, and hover behavior unchanged. The images are 1200×630; `object-cover` already crops them to the section's `aspect-[16/7]` tiles and the tall Mail card, so no layout edits are needed.
3. The section's Mail card and `SuiteMosaic` (the "Five apps · one account" section) are separate: only the "The real product" section changes, per the request.

## Verification

- Load the homepage in the preview and confirm all five tiles render the new cyan previews with no broken images or layout shift.
- Confirm no console errors and a clean build.
- Note: these are page-content images (not share metadata), so they appear on the next publish like any other content edit.
