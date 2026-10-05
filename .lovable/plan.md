# Integrations page refresh (phone-first)

Bring /integrations in line with the new product pages: easier to scan on a phone, grouped by app, and clearer for non-technical owners.

## Page layout
- **Hero**: shorter headline "Works with the tools you already use." and a plain-language lead; jump chips that scroll to each section (Everyday tools, Apps together, AI, Email standards, Request one).
- **See it in action** (new): showcase image (dark charcoal/lime, "3ʙɪ" branding) — 3ʙɪ in the middle connected to logos-free tiles for domain provider, Gmail, calendar apps, Mapbox map, AI assistant.
- **Everyday tools**: domain providers, keep Outlook/Google mail, Gmail, Google/Apple/Outlook calendars, Mapbox, install on any device — swipe row on phones, grid on larger screens.
- **Apps that work together**: Meets in invites, Drive in Mail, directions in bookings, recordings to Drive, AI notes to Mail — shown as small "A → B" cards.
- **AI tools (MCP)** and **Meta Muse**: kept, with plain-language intro first and the code example tucked into a tap-to-open "For developers" panel so phones aren't filled with code.
- **Email standards**: kept, compact chip list.
- **Questions** (new, tap to open): Do I need to be technical?, Do I have to move my domain?, Can I keep Google or Outlook mail?, Which AI tools work with 3ʙɪ?, What if I need something not listed?
- **Request an integration**: the existing form, kept at the bottom.
- New share image for the page (1200x630).

## Check
Phone (390), tablet (820), desktop (1440): nothing runs off the side, images load, jump chips scroll, a question and the developer panel open on tap, the request form still shows, code check passes.

## Technical details
- Rewrite `src/routes/integrations.tsx` using shared `SiteHeader`, `SiteFooter`, `Faq`, `CtaBand`; keep `InquiryForm` untouched.
- New `src/assets/integrations-showcase.jpg`, new `public/og-integrations.jpg`; head() uses it with version query.
