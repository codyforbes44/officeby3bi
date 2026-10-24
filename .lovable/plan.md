# Floating YouTube video on public pages

## What visitors see
- A small rounded video window (about 320px wide on desktop, 240px on phones) floating in the bottom-right corner, playing https://www.youtube.com/watch?v=ujmZ3bZOknQ muted on load.
- A thin cyan-edged glass top bar with three controls: drag handle, minimize, close.
- Drag: move it anywhere with mouse or finger; it stays inside the screen and gently snaps to the nearest side when released.
- Minimize: collapses into a slim tab tucked against the right edge of the browser (play icon + "Watch"). Tap the tab to bring the video back.
- Close: hides it for the rest of the visit.
- Position and minimized state are remembered while the visitor browses between pages.
- Unmute is done with YouTube's own controls inside the player.

## Where
- All public pages that use the shared site footer (homepage, products, Ʒʙɪ pages, contact, legal, resources, install). Not on signed-in pages, booking, shared files, meeting rooms or Maps.
- Hidden for visitors who prefer reduced motion: it starts minimized instead of autoplaying.

## Technical details
- New `src/components/landing/FloatingVideo.tsx`, rendered once from `SiteFooter.tsx` inside `<ClientOnly>`.
- Uses `youtube-nocookie.com/embed/ujmZ3bZOknQ?autoplay=1&mute=1&playsinline=1&rel=0` iframe, lazy-loaded; pointer events for drag with viewport clamping; state in sessionStorage read in `useEffect`.
- Electric Cyan tokens only, accessible labels on buttons, Escape minimizes, z-index below dialogs/menus.
- Verify with Playwright at 390 and 1280: loads, drags, minimizes to right edge, restores, no overflow or errors.
