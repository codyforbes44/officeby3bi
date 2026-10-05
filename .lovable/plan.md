# Maps: best-in-class on every device (phone first)

Covers the Maps app (maps.3bi.io / `/maps`), the Maps product page (`/products/maps`), and the map shown on booking pages.

## Maps app — phone
- Swap the top card for a **bottom sheet** you can drag. It has three heights: peek (search bar plus result summary), half, and full. The map stays visible and usable behind it.
- Big touch targets: 44px buttons, a sticky search bar, and safe-area padding for iPhone notches and home bars.
- Directions stay readable:
  - Time and distance sit in a pinned summary row with Drive / Walk / Bike chips.
  - Turn steps scroll inside the sheet.
  - A **Start** button follows your location and shows the next turn in large text.
- Share a place or route with the phone's share sheet. **Open in Apple/Google Maps** sends you to the phone's own map app.
- When the search box is empty, it shows recent searches (saved on the device) and saved places.
- Replace the pop-up "Label" prompt with a small sheet that has quick picks: Home, Work, Customer.

## Maps app — tablet and desktop
- From `md`: a left side panel (384px) with the full map beside it. From `lg`: a wider panel, and steps and the route summary sit together.
- Arrow keys move through search results. Escape closes the place card. Focus rings are visible.
- Hovering a turn step highlights that part of the route on the map.

## For everyone
- Shows units that suit the visitor's country: feet and miles in the US, meters and kilometers elsewhere. This fixes the mixed meters/miles in turn steps.
- Clear states when something goes wrong: no results, no route, location permission denied, and offline. Each has a "try again" button.
- Screen-reader labels on the map, live announcements when a route is found, and reduced motion respected.
- Page title and link preview update to the searched place or route.

## Maps product page
- Phone-first hero: headline, a "Try it now" search box that opens maps.3bi.io with your search, and a showcase image sized for phones.
- Feature cards become a horizontal swipe row on phones and a grid on desktop.
- New "How customers use it" strip with three steps: find your business, get live-traffic directions, arrive on time.
- Check that every Maps mention across public pages matches: homepage card and FAQ, integrations Mapbox card, footer, product list.

## Booking-page map
- Tapping the mini map opens full directions in 3ʙɪ Maps.
- Adds an "Open in Apple/Google Maps" link. Test it with a real in-person meeting type.

## Verification
- Screenshots at 390, 820 and 1440 wide, checking that nothing scrolls sideways.
- Test search, directions in all three modes, share, save (signed in) and the booking-page map.

## Technical details
- `src/routes/maps.tsx` gets split into `components/maps/BottomSheet.tsx` (pointer-drag snap points, `md:` falls back to a side panel), `PlacePanel.tsx`, `DirectionsPanel.tsx` and `SavePlaceSheet.tsx`.
- `fmtDist` becomes locale-aware (imperial for en-US) and moves to `src/lib/maps-format.ts`.
- Recent searches go in localStorage, read in `useEffect`.
- Native map links use `maps.apple.com/?daddr=` on iOS and `google.com/maps/dir/?api=1&destination=` elsewhere.
- Route-segment highlighting uses a second line layer in `MapView`.
- `head()` on `/maps` uses `validateSearch` values for the title.
- No new services: search and directions stay on the existing server functions.
