# Public site polish: homepage + remaining public pages

The five product pages and Integrations were already rebuilt. This pass makes the homepage best in class and brings every other public page up to the same phone-first standard so the whole site feels like one product.

## Homepage (/)
- Hero: tighter headline + one-line lead, domain box and "Get started" stacked full-width on phones, the five-app tabs become a swipeable chip row on phones, the preview card sits below text on phones.
- Add a short trust strip under the hero (own domain, no ads, guests need no account, installs on any device).
- "Five apps. One account.": swipe row on phones, grid on tablet/desktop; each card links to its product page with a "Live at …3bi.io" tag.
- Replace the Meets-only spotlight with a "See it in action" strip using the existing showcase pictures (swipe on phones).
- Keep Better together, three setup steps, Magnolia Maids example, privacy and Integrations, trimmed and with consistent spacing.
- Questions use the shared tap-to-open list; final call-to-action band kept.
- Larger tap targets (44px+) everywhere; no sideways scroll at any size.

## Sign-in (/auth)
- Phone-first single column: big Google button, email/password below, clear errors, small "what you get" list on desktop side only.

## Legal pages (/privacy, /terms, /acceptable-use, Meets legal pages)
- Readable column, sticky "On this page" jump list (collapsible on phones), last-updated date, shared header/footer.

## Public tool pages (booking pages, booking manage, shared-file link, meeting lobby)
- Review at phone size and fix only layout issues found (button sizes, overflow, safe-area padding). No behavior changes.

## Site-wide
- Header: confirm the bottom-sheet menu lists all five apps + Integrations + Sign in; footer links to every public page.
- Each page keeps its own title, description and share image.
- Verify at 390, 820 and 1440 wide: nothing runs off the side, images load, menus and questions open.

## Not changing
- Product pages and Integrations content (just rebuilt), the app itself, any sign-in or booking behavior.

## Technical details
- Homepage edits in `src/routes/index.tsx`, reuse `Faq`, `CtaBand`, `HeroBackdrop` patterns from `ProductPage.tsx` and showcase assets in `src/assets/`.
- Legal pages via shared `LegalPage` component (add TOC from headings).
- Swipe rows: `snap-x snap-mandatory overflow-x-auto` below `sm`, grid above; `min-w-0` on truncating items.
