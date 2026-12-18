# Reposition the public site for US and international customers

## Goal
Every public page presents Ʒʙɪ as a product company serving customers in the US and abroad, and steers visitors toward creating a free account. The Durant-local framing goes away, except for one factual headquarters line on Contact, Terms and Privacy.

## Decisions already made
- The Durant and Lake Texoma pages stay reachable by direct link, with no links from the homepage, menus or footer.
- Everything stays free during early access. No paid plans or checkout are shown.
- "Headquartered in Durant, Oklahoma, USA" appears only on Contact, Terms and Privacy.

## What changes

### 1. Homepage
- Badge, headline and intro become product-led and match the share image: "Your business, connected." with "Five apps. One account. Your own domain." The "Durant, OK · Local AI Resources" badge is replaced by "Mail · Calendar · Drive · Meets · Maps".
- Main button becomes "Create your free account" and opens sign-up directly. A second, quieter button "Find the right tool" keeps the guided path. Under them: "Free during early access · No card required".
- The "Call or text" line leaves the top of the page; phone stays in the footer and on Contact.
- The "Built in Durant, serving Bryan County & Texoma" block becomes "Why businesses choose Ʒʙɪ": "Works wherever you do" (browser-based, guests see their own time zone), "No jargon", "You own it". The "About us in Durant" link is removed.
- Page title, search description and share-image description drop Durant and describe the five apps on your own domain. The share image and animated clip already carry no local wording and stay as they are.
- A sign-up prompt is added after the suite overview and after the "Better together" section, so a visitor is never more than one section away from starting.
- Prices for SixVox and plan.It are labelled in US dollars.

### 2. Shared menus and footer
- Footer: the "Durant, OK" and "Lake Texoma" links are removed, and the bottom line no longer shows the city.
- Phone is shown in international form (+1 580-217-8444) everywhere it appears.
- Header: a "Pricing" link is added, pointing to the pricing section of the Business page, and the sign-up button reads "Start free".

### 3. Company pages (Solutions, Services, each service page, Projects, Team, Get started, Resources, Business)
- "Durant, OK ·" is removed from every page label, title and search description.
- "Friendly, local help for small businesses around Durant" style copy becomes remote-first: help by video and phone, wherever the customer is. "In Durant or online" and "grab coffee" wording goes.
- Business page: the "Based in / Serving / Region" facts become "Based in: United States", "Serving: Customers worldwide", "Support: Email, phone and video". Pricing section keeps the free offer and adds "Guests never pay" and "No card required" next to the button.
- Team: the founder bio no longer names the city.
- The Get started adviser stops describing Ʒʙɪ as a local Durant team when it writes suggestions.
- Every company page ends with the same "Start free" prompt.

### 4. Product pages (Mail, Calendar, Drive, Meets, Maps, Integrations, Install, the email setup guide)
- Reviewed for local wording (none found today) and for a consistent sign-up prompt. Any page whose closing button differs is brought in line with "Start free · No card required".

### 5. Contact, Terms and Privacy
- Title and intro drop the local service area. Each carries one line: "Headquartered in Durant, Oklahoma, USA".
- Contact adds a line that support is given in English by email worldwide, and by phone and text during US Central business hours.
- No new legal promises are added. I will not write claims about specific privacy laws or countries; those need wording from you or your lawyer.

### 6. Durant and Lake Texoma pages
- Content is left as it is. They lose their links and are taken out of the list of pages sent to search engines, so they stop being promoted but old links keep working.

### 7. Search and sharing details
- The company description used by search engines changes from "Local AI resources ... Durant, OK" to a product description, with service area "Worldwide". The headquarters address remains in that hidden company record, since it is a factual address rather than page copy.

## Not included
- Paid plans, checkout or billing.
- Translations or other languages; the site stays in English.
- Changes to anything behind sign-in.
- Publishing. Changes stay in preview until you publish.

## Technical details
- `src/lib/brand.ts`: new `description`, `phoneIntl`, `headquarters`, `serviceArea: "Worldwide"`; `areaServed` becomes `"Worldwide"`; `location` kept only for the headquarters line. `durant.tsx` and `texoma.tsx` get their own literal local values so they do not change, and `staticData.sitemap` set to `false`.
- `src/routes/index.tsx`: hero, replaced local section, head metadata, extra CTAs. `og:video`/`og:image` tags untouched.
- `SiteHeader.tsx`, `SiteFooter.tsx`, `ParentShell.tsx` (shared closing CTA), `parent.ts` (service and team copy), `advisor.functions.ts` (prompt wording only; limits untouched).
- Routes edited for copy/metadata: `solutions`, `services.index`, `services.$slug`, `projects`, `team`, `get-started`, `resources`, `business`, `contact`, `terms`, `privacy`.
- Tests: update `src/test/brand.test.ts` (worldwide service area, headquarters line, no footer links to the local pages); add a check that no public route head except `/durant` and `/texoma` contains "Durant", and that the sitemap omits both pages.
- Verification: build log, full test suite, and a signed-out browser pass over the homepage, Business, Services, Contact and the footer at desktop and phone widths.
- No database changes.

## Optional ideas
- A dedicated `/pricing` page once paid plans exist.
- Customer quotes or logos on the homepage, if you can supply real ones.
- Showing prices in the visitor's currency when paid plans arrive.
