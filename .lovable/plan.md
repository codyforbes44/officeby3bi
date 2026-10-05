# 3ʙɪ Maps on maps.3bi.io

Open source stack: **MapLibre** (map display) + **OpenFreeMap** (free vector map tiles, no key) + **Photon** (address search, OpenStreetMap data) + **OSRM / FOSSGIS routing** (driving, walking, cycling directions). No accounts or API keys needed.

## What you get

1. **Standalone Maps app** (`/maps`, opens at maps.3bi.io)
   - Full-screen map, dark style matching the suite, phone-first.
   - Search bar with live suggestions for addresses and places.
   - "Directions" panel: from / to, drive / walk / bike, route drawn on map with time, distance and turn-by-turn steps.
   - "Use my location" button; share a place or route link (`/maps?q=...` or `?from=&to=`).
   - Saved places (Home, Work, customers) for signed-in users.
   - Link in the app menu next to Mail, Calendar, Drive and Meets.
2. **Business location on booking pages**
   - When a meeting type's location is an address, the public booking page shows a small map and a "Get directions" button that opens 3ʙɪ Maps.
   - Confirmation emails include a "Directions" link (emails can't run live maps, so it's a link, not a map).
3. **Marketing**
   - `/products/maps` page and Maps added to the products list, homepage cards, header menu and footer.
   - Maps tile added to the share image later only if you ask.

## You'll need to do
- Add a DNS record for maps.3bi.io at GoDaddy and connect it under Project Settings, Domains (same as the other apps).

## Limits to know
- The free public search and directions services ask for fair use. Fine for normal business use; heavy traffic would later need our own server (paid). No live traffic data.
- Map data comes from OpenStreetMap and must show its credit line on the map.

## Technical details
- Packages: `maplibre-gl` only, loaded browser-only (ClientOnly + dynamic import) so it never runs during SSR (prevents the earlier live-site crash class).
- Style: `https://tiles.openfreemap.org/styles/dark` (or `liberty`), attribution control kept on.
- Geocoding: `https://photon.komoot.io/api?q=` with debounce, via a server fn in `src/lib/maps.functions.ts` (adds User-Agent, short in-memory cache, Zod-validated input).
- Routing: `https://routing.openstreetmap.de/routed-{car|foot|bike}/route/v1/...?steps=true&geometries=geojson` via the same server fn.
- Table `saved_places` (owner_id, label, name, lat, lng) with GRANTs + owner-only RLS.
- Routes: `src/routes/maps.tsx` (public, works signed out; saved places when signed in), `src/routes/products.maps.tsx`; `maps.*` host redirect added in `src/routes/index.tsx`.
- Components: `src/components/maps/MapView.tsx`, `MapInner.tsx` (lazy), `SearchBox.tsx`, `DirectionsPanel.tsx`, `MiniMap.tsx` (booking pages).
- Booking: `book.$page.$type.tsx` shows MiniMap when location geocodes; `booking.server.ts` adds directions link.
- Record Maps rule in `src/lib/AGENTS.md`; update roadmap.md.
