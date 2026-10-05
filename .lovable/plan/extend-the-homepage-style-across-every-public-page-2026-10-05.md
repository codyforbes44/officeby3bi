# Extend the homepage style across every public page

Apply the selected Electric Cyan system—dark ink surfaces, cyan signal accents, Space Grotesk headings, DM Sans body text, precise borders, restrained glow, and grid detail—to every signed-out and guest-facing experience. Preserve all existing content, workflows, product imagery, links, forms, booking customization, and live app behavior.

## Shared public design system

- Rename the homepage-only visual scope into a reusable public-site scope while retaining compatibility for the homepage.
- Keep the palette and typography isolated from authenticated Mail, Calendar, Drive, Meets, admin, and settings screens.
- Add reusable public presentation patterns for signal-grid backgrounds, glass surfaces, section bands, compact labels, strong headings, cards, and conversion areas.
- Raise muted-text contrast where necessary for small copy and preserve reduced-motion behavior.
- Update the shared header, product menu, mobile bottom sheet, footer, buttons, fields, focus states, and safe-area handling to match the homepage.

## Product and company pages

- Restyle Mail, Calendar, Drive, Meets, Maps marketing, Integrations, Business, and Contact with the shared Electric Cyan wrapper.
- Refine shared product heroes, “See it in action” areas, feature groups, setup steps, related-product links, FAQs, and final signup areas into the homepage’s full-width visual rhythm.
- Adapt the custom Meets, Integrations, Business, and Contact compositions to the same hierarchy rather than flattening their specialized content.
- Preserve every interactive showcase, inquiry submission, domain onboarding path, pricing statement, and factual capability exactly as it works today.

## Sign-in and policies

- Bring sign-in/sign-up into the same visual language with a branded signal-grid panel and a crisp, focused form surface.
- Restyle all suite and Meets legal pages through the shared legal shell, keeping their readable long-form layout and sticky/mobile contents navigation.
- Keep unique metadata, canonical links, and no-index behavior unchanged.

## Guest booking and sharing

- Restyle public Calendar booking pages, meeting-type selection, slot selection, booking confirmation, and cancel/reschedule views.
- Preserve each business’s chosen booking accent color as a secondary identity cue while cyan remains the suite identity.
- Restyle public Drive file/folder links, password gates, previews, downloads, empty/expired states, and folder navigation.
- Keep guest pages focused and lightweight; do not add marketing sections that distract from completing the task.

## Meetings and Maps

- Restyle Meets loading, error, pre-join, waiting-room, and declined states with the public visual system.
- Preserve the in-call room’s purpose-built full-screen controls and media layout; only align its surrounding brand surfaces where safe.
- Apply the public typography and semantic surface treatment to the Maps shell, search/directions panels, mobile sheet, offline notice, place details, saved/recent places, and navigation banner.
- Preserve Mapbox map styling, map attribution, geolocation, routes, sharing, and full-screen spatial priority.

## Small public utility states

- Align the Gmail connection return screen and public loading/error/not-found states with the same branded surface treatment.
- Keep transient screens fast, minimal, and accessible.

## Technical approach

- Extend semantic OKLCH tokens and reusable classes in the existing Tailwind v4 stylesheet; do not add a Tailwind config or remote CSS imports.
- Apply the public scope through shared shells first, then custom route roots only where no shared shell exists.
- Keep user-supplied booking colors safely local and retain all existing route IDs and URLs.
- Update the architecture note so future public pages use the shared public visual scope rather than duplicating page-specific styles.

## Verification

- Check every marketing, legal, auth, booking, shared-file, meeting, Maps, callback, error, and empty-state route that can be reached without signing in.
- Exercise real public workflows where testable: navigation and product links, domain onboarding handoff, inquiry form validation, booking selection, shared-link/password states, meeting pre-join, and Maps search/directions.
- Verify phone, tablet, and desktop layouts for overflow, clipped text, touch targets, keyboard focus, contrast, reduced motion, safe areas, console errors, runtime errors, and build health.
