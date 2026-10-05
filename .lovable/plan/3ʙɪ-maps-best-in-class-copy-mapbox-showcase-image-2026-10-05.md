# 3ʙɪ Maps: best-in-class copy + Mapbox showcase image

## Goal
Every mention of Maps across the public site reflects what the Mapbox integration actually delivers, and the Maps product page shows a rich image of those capabilities.

## Capabilities to feature (all live today via Mapbox)
- Business and landmark search as you type (finds places by name, not just addresses), biased to the visitor's area
- Driving directions with live traffic, plus walking and cycling, with turn-by-turn steps
- Crisp dark vector map with the lime brand route line, smooth zoom, 3D globe view
- My location, share a place or route by link, saved places
- Map + "Get directions" on in-person booking pages and in confirmation emails
- Runs on Mapbox's hosted service, so it holds up under heavy traffic

## Changes

### 1. New showcase image on the Maps page
- Generate one wide image (about 1600x1000, dark charcoal and lime, no small text): a phone and a desktop window showing the 3ʙɪ Maps dark map with a lime driving route, a search panel with place suggestions, a traffic-colored road segment, a booking card with a mini map and "Get directions", and a share sheet.
- Place it on /products/maps in a new "See it in action" section between the intro and the feature cards, with descriptive alt text and five short labels around it (Search, Live traffic, Directions, Booking pages, Share).

### 2. Maps product page copy
- Title/description: drop "Free" and "built on open maps"; lead with "Maps and live-traffic directions for your business, powered by Mapbox".
- Features rewritten: Smart place search, Live-traffic directions, Walk and bike routes, On every booking page, Share and save, Built to scale (hosted by Mapbox). Remove the "Open source maps" privacy claim; keep "your location stays on your device unless you share it".
- Note: "Live now at maps.3bi.io — no account needed to search or get directions."

### 3. Share image
- Regenerate og-maps.jpg (1200x630) to match the new showcase style and headline "Help customers find you." with "Powered by Mapbox".

### 4. Other references
- Homepage: replace the "Is Maps free to use?" answer (no more "open map data") with: included with every account, powered by Mapbox, guests can open it without signing in. Update the "Directions in every booking" card to mention live traffic.
- Product list (cards, menu, homepage tabs): points become "Find businesses and addresses as you type", "Live-traffic driving, walking and cycling directions", "Directions on every booking page".
- Maps preview mock on the homepage: add a search suggestion row and a traffic note so it matches the real app.
- Integrations page: add a "Mapbox" card (hosted maps, search and live-traffic directions) next to the existing Maps directions links card; mention Mapbox in the page description.
- Footer blurb stays as is.

## Technical details
- Files: src/routes/products.maps.tsx, src/components/landing/ProductPage.tsx (optional `showcase` prop: image + labels, rendered only when provided), src/components/landing/products.ts, src/components/landing/ProductMock.tsx (MapsMock), src/routes/index.tsx (FAQ + Better together card), src/routes/integrations.tsx.
- Showcase image saved to src/assets/maps-showcase.jpg (imported, lazy-loaded, explicit width/height to avoid layout shift); og image to public/og-maps.jpg with cache-bust bumped.
- Verify at 390px, 820px and 1440px: image visible, no sideways scroll, typecheck clean.
