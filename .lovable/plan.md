# Interactive Maps capability views

Turn the five labels in **See it in action** into an interactive, phone-first Maps demonstration. Each tab will open a focused product view while the existing Mapbox showcase artwork remains behind the page headline.

## Experience

- Replace the passive labels and static image with five accessible tabs:
  - Search
  - Live traffic
  - Directions
  - Booking pages
  - Share
- Make tabs swipeable on phones, a compact grid on tablets, and one row on desktop.
- Support click, touch, Arrow keys, Home, and End with clear selected states and matching tab panels.
- Add restrained transitions and respect reduced-motion settings.

## Five Maps views

1. **Search** — app-owned search suggestions for businesses, landmarks, and addresses beside a selected place on the map, including recent and saved places.
2. **Live traffic** — a driving route with clear free-flowing and slowdown segments, current travel time, arrival time, distance, and a traffic-aware alternate route.
3. **Directions** — drive/walk/bike choices, a route overview, Start control, and scannable turn-by-turn instructions with consistent US units.
4. **Booking pages** — an in-person booking confirmation with a mini map, business address, travel time, and one-tap directions through 3ʙɪ Maps or the visitor’s device maps app.
5. **Share** — a selected place or route with copy-link controls, recipient preview, and quick save options for Home, Work, or Customer.

## Presentation

- Build responsive interface mockups using the existing dark/lime design system, shared buttons, semantic tokens, Lucide icons, and lightweight map-style route graphics.
- Keep touch targets generous and panel dimensions stable across screen sizes.
- Use concise copy based only on capabilities already described on the Maps page; retain Mapbox attribution and do not add unsupported claims.
- Preserve the existing hero search, feature cards, customer steps, and suite sections.

## Technical details

- Add a dedicated Maps showcase component following the accessible tab pattern used by Mail, Calendar, Drive, and Meets.
- Pass it through the existing `showcaseContent` extension on the shared Product page, leaving other product pages unchanged.
- Keep the demonstrations presentation-only with local React selection state; they will not make Mapbox requests, request location, or alter saved places.
- Verify every tab at phone, tablet, and desktop sizes for click and keyboard selection, no sideways overflow, reduced-motion support, clean console, and successful compilation.
