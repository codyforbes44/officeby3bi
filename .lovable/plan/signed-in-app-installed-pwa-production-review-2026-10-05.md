# Signed-in app (installed PWA) production review

## Findings
- The installed app is still branded "3ʙɪ Mail" (name, description, home-screen title), though it now holds five apps.
- Long-press shortcuts only offer Inbox, Sent and Domains — no Calendar, Drive, Meets or Maps.
- The Meets dashboard and the Welcome page don't use the shared app frame, so on phones they lack the menu, safe-area spacing (notch/home bar) and the install button that every other signed-in page has.
- Signed-in pages have no per-page browser/tab titles in several places (shows generic title in the app switcher).

## Changes
1. Install details: name "3ʙɪ", short name "3ʙɪ", description covering all five apps; home-screen title "3ʙɪ". Start page stays the inbox (already-installed users keep working; no reinstall needed).
2. Shortcuts: Inbox, Calendar, Drive, Meets, Maps (Android/desktop long-press menu).
3. Meets dashboard and Welcome: wrap in the shared app frame so the phone menu, notch spacing and install button match the rest.
4. Each signed-in page gets its own title ("Inbox — 3ʙɪ", "Calendar — 3ʙɪ", etc.) and stays hidden from search engines.
5. Production check signed in, at phone and desktop sizes: inbox, open email, compose, Calendar, Drive, Meets, Maps, Domains, Settings, Admin; confirm menu reaches every app, no sideways scroll, no errors; confirm manifest and icons load.

## Not changing
- No offline mode / service worker (not requested; keeps updates instant after each publish).
- No behavior changes to mail, calendar, drive, meets or maps.

## Technical details
- `public/manifest.webmanifest`: name/short_name/description/shortcuts; keep `id`, `start_url`, `scope`, `display` unchanged (installed devices cache them).
- `src/routes/__root.tsx`: `apple-mobile-web-app-title` → "3ʙɪ".
- `_authenticated/meet.index.tsx`, `welcome.tsx`: wrap content in `AppShell`.
- Add `head()` with title + `robots: noindex` to each `_authenticated/*` route.
- Verify with a minted session via Playwright at 390 and 1440.
