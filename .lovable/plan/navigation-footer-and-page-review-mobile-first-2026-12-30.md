# Navigation, footer and page review — mobile first

## What the review found

Checked in preview on phone (390), tablet (768) and desktop (1280) across 22 public pages, plus the menu, footer and signed-in sidebar code.

- No page scrolls sideways on a phone, and every public page has one main heading. The exception is the sign-in page, whose main heading is hidden on phones.
- Top menu: the two dropdowns behave differently. "Products" opens on click; "Ʒʙɪ" opens only on hover or keyboard focus, so it cannot be opened by tapping on a tablet. Its label does not say what is inside.
- Top menu: Integrations and Resources disappear on medium screens, the Download page is missing on desktop, and most items do not show which page you are on.
- Phone menu: items are in a different order from desktop, there is no "Start free" button inside it, and it contains a "Part of 3BI" link that points back to the same site.
- Footer: six columns and 34 links. "Ʒʙɪ" and "Services" overlap, and "Company" mixes product, support and sign-up links. On a phone this is a very long two-column list.
- Signed-in sidebar: about 20 items in one flat list. Four of them are support contacts, and settings sit between apps. On a phone the five apps are only reachable by opening the drawer.
- Each public page has 1 to 7 links or buttons shorter than the 40px comfortable tap height on phones.

## Top menu (public pages)

One structure, the same order on every device:

```text
Products ▾   Services ▾   Pricing   Resources ▾          Support   Sign in   [Start free]

Products  : Mail, Calendar, Drive, Meets, Maps  |  3ʙɪ OS (New), All tools, Integrations
Services  : the six services  |  All services, Recent projects, Find the right fit
Resources : Email setup guide, AI resources, Download the app, Contact support
```

- Every dropdown opens by tap, click or keyboard, closes with Escape or an outside tap, and announces open/closed to screen readers.
- The current section is highlighted.
- Signed-in visitors see "Open app" instead of Sign in / Start free (unchanged).
- Tablet shows the same menu as desktop; nothing is hidden by screen width.

## Phone menu

- Same three groups in the same order, as collapsible sections with Products open by default.
- "Start free" and "Sign in" pinned at the bottom of the sheet, within thumb reach.
- Remove the self-pointing "Part of 3BI" link.
- All rows at least 48px tall.

## Footer

Four link columns instead of five, plus the brand block:

```text
Brand + contact | Products        | Services       | Company              | Legal
                | 5 apps          | 6 services     | Pricing              | Privacy
                | 3ʙɪ OS          | All services   | Projects             | Terms
                | All tools       |                | Resources            | Acceptable use
                | Integrations    |                | Email setup guide    | Meets policies
                | Download        |                | Contact              |
                |                 |                | Report abuse         |
```

- The three Meets legal links become one "Meets policies" link to the Meets privacy page, which already links to the other two; if it does not, keep all three.
- On phones, the columns become tap-to-open sections so the footer is short; contact links stay visible.
- Bottom bar: copyright plus Privacy and Terms.
- "Start free" leaves the link list and becomes one clear button in the brand block.

## Signed-in app menu

- Group the sidebar under headings: **Mail** (compose, folders), **Apps** (Calendar, Drive, Meets, Maps, Gmail), **Manage** (Domains & addresses, Spam & senders, Integrations, Form messages, Admin), **Help** (one "Help & support" item opening the contact page, which already lists email, phone and text).
- Notifications, password, install and appearance move into one "Account" section above Sign out.
- On phones, add a bottom bar with Mail, Calendar, Drive, Meets and More (More opens the existing drawer). The compose button moves up so it does not cover the bar.
- Nothing about what each screen does changes.

## Page-by-page pass

For every public page and each signed-in screen, at 390, 768 and 1280 wide:

- Raise small links and buttons to a comfortable tap size.
- Show the sign-in page's main heading on phones.
- Consistent page spacing, heading sizes and one primary button per section.
- Text stays readable without zooming; tables and code samples scroll inside their own box.
- Keyboard focus is always visible; menus and dialogs can be closed with the keyboard.
- Fix anything else the pass demonstrates, and list each fix in the final report.

## Not changing

- Page wording, prices and offers; free during early access stays, and no Team, Snow or Durant emphasis returns.
- Hidden local pages stay unlinked. The Maps page keeps its full-screen layout without the site menu.
- Sign-in, data, security rules, share previews, the logo animation and page addresses.
- Nothing is published.

## Technical details

- `SiteHeader.tsx`: replace the two hand-rolled dropdowns with one shared menu definition (new `nav.ts` beside `products.ts`, derived from `PRODUCTS` and `SERVICES`) rendered by the existing shadcn navigation/dropdown primitives on `md+` and by an accordion inside the existing bottom Sheet below `md`. Use `Link` with `activeProps`.
- `SiteFooter.tsx`: read the same `nav.ts`; `<details>`-based sections below `md`, grid from `md`.
- `mail/AppShell.tsx`: grouped sidebar sections; new bottom tab bar component shown below `lg`, with safe-area padding; move the compose FAB above it.
- `auth.tsx`: make the `h1` visible on small screens (or promote the visible heading).
- Tests: extend the Playwright footer/menu checks for the new link set at 390 and 1280, keyboard open/close of each dropdown, and no `/team`, `/durant`, `/texoma` links; update any unit tests that assert the footer or menu lists. Run the full suite and read the build log.
- Sitemap, route files' heads and `staticData` are untouched.
- Add one AGENTS.md rule: public menu and footer read from a single `nav.ts`.
