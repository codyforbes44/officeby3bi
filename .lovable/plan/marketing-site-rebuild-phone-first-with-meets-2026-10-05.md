# Marketing site rebuild, phone first, with Meets

## Goal
Rebuild the public 3bi.io site so it looks and works great on phones first, then on tablets and desktops. Present the four apps — Mail, Calendar, Drive and Meets — as one suite. Each app gets its own page.

## Pages
- **Home (/)**: a short headline, the domain sign-up box, and a preview that switches between the four apps when you tap or swipe. After that come: the four app cards, "Better together", three setup steps, an example business (Magnolia Maids), privacy, frequently asked questions, and a final sign-up prompt.
- **New app pages**: /mail, /calendar-app, /drive-app and /meet. Each has its own headline, top features, screenshots-style mockups, and a "Start free" button. Signed-in people go straight into the app. The names avoid clashing with the existing in-app /calendar and /drive pages.
- **Integrations, Privacy, Terms, Acceptable use**: restyled to the new layout. The wording stays the same.

## Navigation
- **Phone**: the logo on the left, and "Get started" plus a menu button on the right. The menu slides up from the bottom with large tap targets: Mail, Calendar, Drive, Meets, Integrations, Sign in.
- **Tablet and desktop**: a top bar with Products (Mail · Calendar · Drive · Meets), Integrations, Sign in and Get started.
- The bar stays at the top while you scroll and respects iPhone notch and home-bar spacing.
- A simpler footer with grouped links: Products, Company, Legal.

## Quality bar
- Spacing and type sizes start from phone widths (360px) and grow at larger screens. Nothing scrolls sideways. Every button is at least 44px tall.
- Fast first load: no heavy images above the fold, the mockups are built from page elements, and fonts are loaded early.
- Gentle motion, turned off when the visitor asks for reduced motion. Visible keyboard focus and readable contrast.
- Every page gets its own title, description and share tags.
- I'll check every page at phone (390px), tablet (820px) and desktop (1440px) widths.

## Note on Meets
- The Meets nav item and the /meet page will be live right away. Until the video calling is built, "Start a meeting" sends people to sign up. The Meets app itself continues after this, once you add the LiveKit keys.

## Technical details
- New shared pieces in `src/components/landing/`: `SiteHeader` (rebuilt, with a Sheet bottom drawer below `md`), `SiteFooter`, `ProductMock` (Mail, Calendar, Drive and Meet variants), `Section`, `FeatureGrid`, `CtaBand`, and `products.ts` (a single list of products shared by the nav, footer and cards).
- Routes: `mail-app`? No — use `src/routes/products.mail.tsx`, `products.calendar.tsx`, `products.drive.tsx` and `products.meet.tsx` at /products/*. `/meet` becomes the marketing landing and later the Meets host entry. Header links point to /products/*.
- `src/routes/index.tsx` is rewritten using the shared sections. The existing calendar.*/drive.* host redirect logic stays as is.
- Only semantic tokens, keeping the existing dark theme, lime accent, and Sora/Manrope fonts. Headers use grid with `min-w-0`/`shrink-0`.
- Record the marketing structure rule in `AGENTS.md`.
- Add this task and the pending Meets build to `roadmap.md`.
