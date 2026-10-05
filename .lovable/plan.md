# Meets page refresh (phone-first)

Bring /products/meet in line with the new Mail, Calendar and Drive pages while keeping its extra sections (AI notes, comparison, pricing).

## Meets product page
- **Hero**: keep "Meetings that take their own notes."; tighter lead; buttons "Start free" + "Join a meeting" (opens meet.3bi.io); note "Live now at meet.3bi.io — guests join from a link, no account or download."
- **See it in action** (new): showcase image (dark charcoal/lime, "3ʙɪ Meets" branding) — phone in a call with grid view and reaction, desktop speaker view with screen share, live captions and REC badge, plus an "AI summary" email card. Labels: HD video, Guest links, Screen share, Live captions, Recordings to Drive, AI notes.
- **Features**: keep the 12, shown as a swipe row on phones (grid on tablet/desktop), grouped under one heading.
- **AI notes section**: kept; steps get the same numbered style as other pages.
- **Comparison table**: tightened for phones (shorter rows, no sideways scroll), "Others" header clarified as "Typical video apps".
- **Pricing**: kept (Guests free, included with the suite).
- **Questions** (new, tap to open): Do guests need to download anything? Is there a time limit? Where do recordings go? Who gets the AI summary? Does it work on phones?
- Meets preview mock: add caption line and "AI notes on" chip.
- New Meets share image (1200x630).

## Elsewhere
- Products menu Meets points reviewed for consistent wording.

## Check
Phone (390), tablet (820), desktop (1440): nothing runs off the side, images load, a question opens on tap, code check passes.

## Technical details
- Page stays custom (not `ProductPage`); reuse a shared FAQ block by extracting it from `ProductPage` into an exported `Faq` component.
- New `src/assets/meet-showcase.jpg`; replace `public/og-meet.jpg`; bump share-image version.
