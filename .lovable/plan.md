# Full-app review and mobile-first polish

Goal: one pass over every page of 3ʙɪ (public site, guest pages, signed-in apps) to confirm nothing is missing, fix what's broken or inconsistent, and tighten the phone experience first, then tablet and desktop. Behavior of working tools stays the same.

## 1. Content completeness audit
- Check every page has accurate, current copy for all five apps (Mail, Calendar, Drive, Meets, Maps) plus Resources, Install, Business, Contact, Integrations, legal pages.
- Remove leftover old wording ("3ʙɪ Mail" where the suite is meant, lime-era text, stale claims like "no storage limit", stray "Cleaner homes" art text).
- Confirm header, footer, signed-in menu link to every page (Resources, Install, Form messages, Maps, Meets, Admin for admins).
- Unique title/description/social preview on every public page.

## 2. Public pages (phone first)
- Home, product pages, Integrations, Resources, Install, Business, Contact, sign-in, legal.
- Fix tap-target sizes (min 44px), text sizes, spacing, horizontal overflow, sticky header and bottom-sheet menu, image cropping (incl. tall Mail card on homepage).
- Guest pages: booking pages, booking manage link, shared Drive file, meeting lobby, short links.

## 3. Signed-in apps (phone first)
- Mail (folders, reader, compose, attachments, AI helpers), Gmail view, Form messages, Domains, Settings, Calendar + booking setup, Drive, Meets dashboard, Maps, Welcome, Admin.
- Check back navigation on phones, drawers/dialogs fit small screens, safe-area spacing for notch/home bar, empty and error states, loading states.

## 4. Consistency
- Electric Cyan colors and Space Grotesk / DM Sans everywhere; remove any hard-coded colors that bypass the theme.
- Shared buttons, cards and headings used the same way across apps.

## 5. Verification
- Automated browser walk of every page at 390, 820 and 1440 px, signed out and signed in: no overflow, no console/runtime errors, screenshots reviewed.
- Exercise key flows once: sign in, open/send mail, book a meeting, upload/share a file, start a meeting lobby, search a place.
- Clean build; update roadmap.

## Not included
- New features, pricing changes, or new apps.
- Real-device install and notch checks (can't be done from here; flagged for you).

## Technical details
- Work split by area (public, guest, Mail, Calendar/Meets, Drive/Maps/settings) via parallel sub-tasks, each with Playwright screenshots under /tmp/browser.
- Respect AGENTS.md rules (URL-state for open items, sandboxed email HTML, server-side security checks, scoped public-electric / secure-electric themes).
- Fixes limited to presentation code and copy unless a bug is found.
