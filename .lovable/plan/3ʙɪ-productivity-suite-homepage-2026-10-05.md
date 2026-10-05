# 3ʙɪ Productivity Suite homepage

Reposition 3bi.io from a mail-only page to the front door for the whole suite: Mail, Calendar, Drive, plus Integrations (MCP + Meta Muse). Keep the current dark theme, lime accent, Sora/Manrope fonts.

## Page outline
1. **Hero** — "Your business, on your own domain." Subline: email, calendar bookings and file storage in one private suite. Keep the domain field (pending-domain onboarding) and a "Sign in" button. Visual: three stacked app previews (inbox, week calendar, file grid) replacing the single inbox mock.
2. **The suite** — three large cards (Mail, Calendar, Drive), each with 3 key benefits and a link to its own address (inbox.3bi.io, calendar.3bi.io, drive.3bi.io).
3. **Better together** — how the apps connect: bookings send from your domain address, notices land in your inbox, attach from Drive / save to Drive, Muse organizes mail.
4. **Set up in three steps** — add domain, add DNS records, start using all three apps.
5. **Built for small businesses** — short use-case strip (service businesses, freelancers, teams) with a Magnolia Maids-style example: booking page, hello@ address, shared files.
6. **Privacy and control** — your domain, keep your current email, private files, review-before-apply AI, no ads.
7. **Integrations** — MCP for developers and Meta Muse, linking to /integrations.
8. **FAQ** — updated for the suite (pricing placeholder removed unless provided, storage, booking, Gmail).
9. **Final call to action** — "Start with your domain."

Header nav: Mail, Calendar, Drive, Integrations, Sign in. Footer lists all apps.

## Not changing
Sign-in, onboarding flow, calendar/drive host redirects, installed-app start page.

## Technical details
- Edit `src/routes/index.tsx` only (split preview mocks into small local components); keep the isomorphic host redirect and localStorage domain handoff intact.
- Update head(): title "3ʙɪ — Mail, Calendar & Drive on your own domain", matching description, og/twitter tags.
- Semantic tokens only; mobile-first layout; verify with a phone and desktop screenshot.
