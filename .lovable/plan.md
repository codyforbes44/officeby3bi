# Restore the public map for signed-out visitors, safely

## What is confirmed
- Place search and directions (`searchPlacesFn`, `getRouteFn` in `src/lib/maps.functions.ts`) require a signed-in account. This was added on purpose in the security pass, because each lookup is paid for and was open to anyone.
- The public `/maps` page (listed in the sitemap) and the location map on public booking pages (`MiniMap` in `book.$page.$type.tsx`) still call them. Signed-out visitors get no search results and no directions, and the booking map silently disappears.

## The trade-off
Giving visitors lookups again means paid lookups are reachable without an account. The plan keeps that small and capped instead of open. A later security scan may still list it as an accepted public feature, like the contact form.

## Changes
1. Booking pages: a new public lookup that takes only the booking page and meeting type, reads the host's own address from the database, and returns its position. A visitor cannot choose what is looked up. Limited per visitor and overall.
2. `/maps` for visitors: search and directions work signed out with a small allowance per visitor and a daily ceiling across all visitors. Signed-in accounts keep their current, larger per-account limits.
3. When a visitor's allowance runs out, the page shows "Sign in to keep searching" instead of an empty result. The booking page keeps a plain "Open in Google Maps" link when the map cannot load, so the location is never hidden.
4. Everything refuses when a counter cannot be reached, as today.

## Proposed limits (fixed on the server)
- Visitor search: 30 per hour, 100 per day per visitor; 2,000 per day overall.
- Visitor directions: 10 per hour, 30 per day per visitor; 500 per day overall.
- Booking-page map: 60 per hour per visitor; 2,000 per day overall.

## Technical details
- `maps.functions.ts`: replace `requireSupabaseAuth` on the two functions with an optional-session check: a valid bearer token is verified and counted with `guardMaps(userId, …)`; no token goes through `guardPublic("mapsSearch" | "mapsRoute", …)` keyed by the edge-reported address. An invalid token is rejected, not downgraded.
- `quota.server.ts`: add `mapsSearch`, `mapsRoute`, `bookingMap` to `PUBLIC_LIMITS` (per caller plus global).
- New `bookingPlaceFn({ page, type })` in `booking.functions.ts`: strict slug validation, loads the in-person address with the service client, geocodes through `mapboxServer`, returns `{ lat, lng } | null`. `MiniMap` takes `page`/`type` and calls it; the fallback link uses the address text.
- `maps.tsx` / `SearchBox.tsx`: surface the limit message with a sign-in action.
- No database migration; existing `consume_public_quota` is reused.
- Update the Maps rule in `src/lib/AGENTS.md` and the Maps cases in `src/test/security-findings.test.ts` (signed-out counted and capped, over-limit refused, invalid token refused, signed-in unchanged, booking lookup ignores visitor-typed text).
- Preview only; nothing published.

## Alternative
Keep Maps sign-in only and instead make the pages honest about it: `/maps` shows a sign-in prompt, and booking pages show the address with an "Open in Google Maps" link. No paid lookups for visitors at all.
