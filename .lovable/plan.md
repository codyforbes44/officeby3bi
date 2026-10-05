# New share image for the 3ʙɪ Suite homepage

Replace the current Mail-only link preview (shown when 3bi.io is shared on iMessage, Slack, LinkedIn, X, WhatsApp) with a suite image.

## Design
- 1200x630, dark background with the lime accent, matching the site.
- Headline: "Your business, on your own domain."
- Small label: "3ʙɪ Suite" with the logo mark.
- Three app tiles side by side: Mail (inbox rows), Calendar (week view with bookings), Drive (folder/files), each labeled.
- Footer line: "Mail · Calendar · Drive — 3bi.io".
- Large, high-contrast text that reads at small preview sizes; key content kept away from the edges so platforms that crop still show it.

## Steps
1. Generate the image at premium quality (it contains text), inspect it full size, and regenerate if any text is misspelled or cropped.
2. Save it as the site's share image, replacing the old one (kept as a backup copy).
3. Keep the homepage's share-image tags pointing at it; confirm they're correct.

## Note
The new preview appears on the live site after the next publish. Apps that already cached the old preview may keep showing it for a while.

## Technical details
- Overwrite `public/og.jpg` (backup to `public/og-mail-old.jpg`), under ~300 KB JPEG.
- `src/routes/index.tsx` head already references `https://3bi.io/og.jpg` for og:image and twitter:image; add og:image:width/height (1200/630).
