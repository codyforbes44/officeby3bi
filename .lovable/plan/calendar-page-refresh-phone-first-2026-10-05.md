# Calendar page refresh (phone-first)

Bring /products/calendar up to the level of the new Mail and Maps pages, and tidy Calendar mentions across the public pages.

## Calendar product page
- **Hero**: sharper headline ("Bookings that fill themselves.") and lead; domain field stays the main action; note "Live now at calendar.3bi.io — guests book without an account."
- **See it in action**: new showcase image (dark charcoal/lime, "3ʙɪ Calendar" branding) — phone booking page with meeting types and open times, desktop week view, confirmation email with calendar invite. Labels: Booking pages, Meeting types, Time zones, Invites from your address, Reminders, Meets links.
- **What you get**: 9 cards (swipe row on phones): Booking pages, Multiple meeting types, Any time zone, Invites from your address, Reminders, Easy cancel & reschedule, Meets link added automatically, Directions for in-person visits, Repeats/colors/multiple calendars, Every view.
- **How it works**: 3 steps — Set your hours, Add meeting types, Share your link.
- **Questions** (tap to open): Do guests need an account? Does it work with Google/Apple/Outlook calendars? Can I take payments? (not at booking), Several businesses? Cancel/reschedule?
- Calendar preview mock on the page: add a booking card with "via booking page" and a Meets link chip.
- New Calendar share image (1200x630) matching the showcase.

## Elsewhere
- Homepage Calendar card and menu points reworded for consistency (booking pages, own-address invites, reminders).

## Check
Phone (390), tablet (820), desktop (1440): nothing scrolls sideways, images load, a question opens on tap, code check passes.

## Technical details
- Reuses `ProductPage` props `showcase`, `steps`, `faq` (already built for Mail).
- New `src/assets/calendar-showcase.jpg`; replace `public/og-calendar.jpg`; bump share-image version.
- Copy edits in `products.ts` and `ProductMock` CalendarMock only.
