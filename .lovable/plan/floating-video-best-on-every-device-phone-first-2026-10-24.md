# Floating video: best on every device, phone first

## Phone (under 640px)
- Smaller default player (about 200px wide, 60% of screen at most) parked bottom-right above the iPhone home bar and clear of the sticky header/menu buttons.
- Bigger touch targets: 44px minimize/close buttons and a taller drag bar.
- Flick to dismiss: dragging it off the right edge minimizes it to the "Watch" tab.
- The "Watch" tab sits lower on the right edge (thumb reach) and respects the safe area on notched phones.
- Hides itself while the phone menu or a dialog is open, and while someone types in a form (keyboard open), then comes back.

## Tablet and desktop
- 280px on tablets, 320px on desktop, with an optional larger size toggle (480px) on desktop.
- Snaps to the nearest of four corners instead of only left/right.
- Keyboard: Tab reaches the controls, arrow keys move the player, Escape minimizes; visible focus rings.

## All devices
- Rotation/resize keeps it on screen and in its corner.
- Pauses loading if the visitor's connection is set to save data (shows the still image with a play button instead).
- Stays out of the way of the bottom-right pop-up notifications.
- Respects reduced motion (no snapping animation, starts minimized).

## Technical details
- Changes limited to `src/components/landing/FloatingVideo.tsx` (corner snapping, size presets, safe-area insets via `env(safe-area-inset-*)`, `visualViewport` for keyboard, `navigator.connection.saveData`, a MutationObserver/`[data-state=open]` check for open dialogs/sheets).
- Keep the single root-mounted player so it never reloads between pages.
- Verify with Playwright at 360, 390, 820 and 1440: placement, drag, corner snap, flick-to-minimize, restore, menu-open hiding, no overflow or errors.
