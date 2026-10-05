# Interactive Calendar capability views

Turn the six labels on the public Calendar page into an interactive, phone-first product demonstration matching the new Mail experience. Selecting a tab will replace the static showcase with a focused, realistic 3ʙɪ Calendar view.

## Experience

- Keep the section title **See it in action**.
- Replace the passive label chips and image with an accessible six-tab control:
  - Booking pages
  - Meeting types
  - Time zones
  - Invites from your address
  - Reminders
  - Meets links
- Make the tab row horizontally swipeable on phones, a compact grid on tablets, and one row on desktop.
- Give every tab a clear selected state, keyboard arrow/Home/End navigation, and matching tab-panel semantics.
- Use subtle panel transitions and respect reduced-motion settings.

## Six Calendar views

1. **Booking pages** — a polished guest booking page with business identity, service choice, date, open times, and a clear confirmation path; no account required.
2. **Meeting types** — an owner view for quote calls, in-person visits, and consultations, showing duration, buffer, location, and availability differences.
3. **Time zones** — side-by-side owner and guest time zones demonstrating that open slots are translated automatically before booking.
4. **Invites from your address** — a completed booking and calendar invite sent from the business address, with date, time, location, and add-to-calendar actions.
5. **Reminders** — the reminder timeline for guest confirmation, day-before reminder, owner notice in 3ʙɪ Mail, and cancel/reschedule controls.
6. **Meets links** — an online booking with its 3ʙɪ Meets link automatically added to the confirmation, invite, and owner calendar event.

## Presentation

- Build responsive interface mockups with the existing dark and lime design system rather than generating six new images.
- Keep the existing Calendar showcase image as the hero background artwork; the interactive views become the primary demonstration below.
- Use touch-friendly controls, stable panel heights, semantic design tokens, shared Button components, and Lucide icons.
- Keep copy concise and outcome-focused, with realistic business examples but no new pricing or unsupported product claims.

## Technical details

- Add a dedicated Calendar showcase component under the shared landing components, following the proven tab behavior and accessibility pattern from the Mail showcase.
- Pass it through the existing `showcaseContent` extension on the shared Product page, so other product pages remain unchanged.
- Keep the demonstration presentation-only with local React selection state; no backend or real booking data is involved.
- Verify every tab at phone, tablet, and desktop sizes, including click and keyboard selection, swipe access, reduced motion, no console errors, and no sideways page overflow.
