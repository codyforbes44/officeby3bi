# Drive page refresh (phone-first)

Bring /products/drive up to the level of the new Mail and Calendar pages, and tidy Drive mentions on public pages.

## Drive product page
- **Hero**: headline "Your files, privately shared." with a clearer lead; domain field stays the main action; note "Live now at drive.3bi.io — anyone can open a shared link, no account needed."
- **See it in action**: new showcase image (dark charcoal/lime, "3ʙɪ Drive" branding, address drive.3bi.io) — phone file list with folders, a PDF/photo preview on desktop, and a share sheet with link, password and expiry. Labels: Previews, Share links, Passwords & expiry, Team access, Big uploads, Works with Mail.
- **What you get**: 9 cards (swipe row on phones): Instant previews, Share by link, Passwords & expiry, Share with your team, Big uploads (5 GB, resumes on weak signal), Works with Mail, Meets recordings saved here, Stay organized (folders, stars, search, ZIP), 30-day trash.
- **How it works**: Upload from any device, Preview without downloading, Share a link or invite a teammate.
- **Questions** (tap to open): Who can see my files?, Do people need an account to open a link?, Which files preview?, How big can files be?, Deleted something by mistake?
- Drive preview mock: add a "Shared · link" tag on one file and a "Password" chip.
- New Drive share image (1200x630) with a clean, correct "3ʙɪ Drive" label (fixes the earlier garbled one).

## Elsewhere
- Products menu Drive points reworded for consistency.

## Check
Phone (390), tablet (820), desktop (1440): nothing runs off the side, images load, a question opens on tap, code check passes.

## Technical details
- Reuses `ProductPage` `showcase`, `steps`, `faq` props.
- New `src/assets/drive-showcase.jpg`; replace `public/og-drive.jpg`; bump share-image version.
- Copy edits in `products.ts` and `ProductMock` DriveMock only.
