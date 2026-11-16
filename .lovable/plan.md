# Light mode for signed-in users

## What you'll get
- A **Light / Dark / Match my device** switch in the signed-in app menu (and on the Welcome/settings screens).
- Light mode covers every signed-in area: Mail, Calendar, Drive, Meets, Maps, Domains, Forms, Gmail, Settings, Admin.
- Public pages (homepage, product pages, booking pages, sign-in, guest meeting links) always stay in the current dark Electric Cyan look — signing out returns to dark.
- The choice is saved to the account, so it follows the user across devices, with an instant local copy so there's no flash of the wrong colors on load.

## Light palette (Electric Cyan, light)
- Soft cool-white background, white cards, slate text, deeper cyan accent for readable buttons and links (meets contrast guidelines), subtle cyan-tinted borders and sidebar.
- Same fonts (Space Grotesk / DM Sans), same layout, same spacing.

## Review pass
- Sweep all signed-in screens for spots that hardcode dark colors (about 6 files use fixed white/black text) and switch them to theme colors.
- Check maps (switch to a light map style), video tiles, email reader, file previews, toasts, dialogs and the mobile drawer in both modes.
- Email bodies stay in their isolated preview, shown on a white surface in both modes so senders' designs render correctly.

## Technical details
- `src/styles.css`: keep current tokens as dark default; add a `.light` token block (all shadcn tokens + sidebar + gradients/shadows); scope `.home-electric` untouched.
- Theme applied as a class on a wrapper in `_authenticated/route.tsx` (not `<html>`), so public routes can never inherit it; Sheet/Dialog portals get the class via a small portal-container/`document.documentElement` toggle that is removed on unmount of the authenticated layout.
- New `profiles.theme` column (`light|dark|system`, default `dark`); `useTheme` hook reads localStorage in `useEffect`, syncs with profile, listens to `prefers-color-scheme` for system.
- Mapbox style swaps by theme; fix hardcoded `text-white`/`bg-black` in authenticated components.
- Test: theme resolver (system → device preference; public routes always dark).
- Playwright checks of each signed-in area in light and dark at phone and desktop widths.
