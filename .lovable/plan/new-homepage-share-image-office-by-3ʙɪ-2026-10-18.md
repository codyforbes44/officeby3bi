# New homepage share image (Office by 3ʙɪ)

Replace the homepage link preview (shown when 3bi.io is shared on iMessage, Slack, LinkedIn, X, WhatsApp) with a new image matching the current darker technical-cyan look and new teal-ring logo.

## Design
- 1200x630, near-black navy background, faint cyan grid with soft top glow (matches the current site).
- Top-left: new logo mark + "Office by 3ʙɪ".
- Small spaced cyan label: "MAIL · CALENDAR · DRIVE · MEETS · MAPS".
- Large headline: "Your business, connected." with "connected" in the cyan gradient.
- Subline: "Five apps. One account. Your own domain."
- Right side: a clean phone + desktop scene showing the inbox and a booking calendar, linked by the workflow line (Booked → Met → Saved → Arrived → Followed up).
- Footer: "3bi.io · Free to start".
- Large high-contrast text, key content kept inside safe margins so cropped previews still read.

## Steps
1. Generate the background/scene art at premium quality, then place the exact text and logo on top so "3ʙɪ" spelling is perfect.
2. Inspect at full size and at small thumbnail size; fix any issues.
3. Save as the site share image (old one kept as a backup), under ~300 KB.
4. Bump the homepage share-image version so apps fetch the new one.

## Note
The new preview shows on the live site after the next publish; apps that cached the old one may show it for a while.

## Technical details
- Overwrite `public/og.jpg` (backup `public/og-suite5-old.jpg`); compose text with PIL using Space Grotesk/DM Sans and `public/favicon.svg` logo.
- `src/routes/index.tsx` head: change `?v=11` to `?v=12` for og:image and twitter:image; keep width/height 1200/630 and add og:image:alt.
