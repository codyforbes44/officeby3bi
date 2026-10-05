# Authenticated experience — Electric Cyan redesign

## Goal
Bring every signed-in 3ʙɪ workspace screen into the same Electric Cyan, Space Grotesk, and DM Sans visual system as the public site, while preserving the existing workflows, permissions, data behavior, and mobile-first layouts.

## Scope

### 1. Unify the signed-in visual foundation
- Promote the public Electric Cyan palette and typography into the default authenticated design tokens so dialogs, menus, sheets, toasts, and other portaled controls inherit the same theme.
- Add a secure-app surface treatment for the subtle signal grid, cyan focus states, restrained glow, translucent panels, borders, and selected states.
- Keep destructive, warning, calendar-color, status, and accessibility semantics distinct rather than turning every state cyan.
- Update the architecture note so the shared visual system is authoritative across public and authenticated screens.

### 2. Rework the shared signed-in shell
- Restyle the desktop sidebar, phone header, navigation drawer, unread indicators, account tools, sign-out action, compose action, and mobile floating compose button.
- Improve hierarchy between product navigation, mail folders, addresses, settings, and account actions without changing destinations or visibility rules.
- Preserve the current phone/tablet/desktop behavior, safe-area spacing, full-height PWA layout, URL-driven selections, and session-safe sign-out flow.

### 3. Apply the system to every secure page
- **Mail:** message list, selected toolbar, reader, sender history, attachments, AI assistance, spam actions, unsubscribe states, category filters, empty/loading states, Muse review flow, and compose experience.
- **Gmail:** connection/reconnection, folders, search, message list and reader, synchronized Trash actions, loading/error states, and Muse review flow.
- **Domains & addresses:** domain navigation, DNS status and record views, address/alias management, default sender state, mobile detail navigation, and verification feedback.
- **Calendar:** calendar chrome, agenda/month/week/day views, event chips, calendar controls, event dialog, and responsive navigation.
- **Booking management:** business pages, meeting types, availability, bookings, links, dialogs, and empty states.
- **Drive:** search and view controls, breadcrumbs, list/grid files, upload progress, drag state, preview, share/link/password/expiry/move dialogs, team access, and Trash.
- **Meets:** dashboard, personal room, schedule/upcoming/recent/recordings views, plus Electric Cyan control chrome for joined calls, people, chat, captions, waiting-room controls, and mobile panels while keeping video itself visually neutral.
- **Spam & senders:** blocked/trusted lists, subscriptions, forms, statuses, and empty/loading states.
- **Integrations:** AI engine selection, MCP permissions, key creation/reveal/revoke states, and setup guidance.
- **Admin:** access-denied/loading states, tab navigation, metric panels, dense tables, filters, statuses, and destructive actions.
- **Welcome/setup:** full first-domain onboarding flow, progress steps, form, skip action, safe areas, and transition into Domains.
- Restyle shared install, notification, password, Drive picker, preview, and compose overlays so no secure workflow falls back to the old lime theme.

### 4. Responsive and interaction refinement
- Keep touch targets at least 44px on phones and preserve keyboard navigation, labels, focus rings, scroll regions, reduced-motion behavior, and no-horizontal-overflow guarantees.
- Retain dense professional layouts on wide screens while making toolbars, tab rows, tables, dialogs, and secondary actions usable on narrow screens.
- Preserve sandboxing for email HTML and external document previews; style only their surrounding reader chrome.

### 5. Verification
- Exercise all authenticated routes with a real signed-in session at phone, tablet, and desktop widths.
- Check the central flows: open/read mail, compose, Gmail states, domain detail, calendar views/event dialog, booking settings, Drive list/grid and dialogs, Meets dashboard/call chrome, sender settings, integrations, admin states, and onboarding.
- Verify safe areas, overflow, keyboard focus, loading/empty/error states, dialogs/sheets, reduced motion, console/runtime errors, and the final build signal.
- Normalize each secure route’s private page metadata where required, keeping signed-in pages excluded from indexing.

## Technical approach
- Reuse semantic tokens and existing Button/form/dialog primitives; do not hardcode the public palette throughout feature files.
- Use one authenticated visual scope plus small shared utility classes for app surfaces, avoiding broad selectors that could alter email bodies, Mapbox, Office/PDF previews, or LiveKit video media.
- Refactor repeated page-shell, panel, toolbar, and state patterns where that reduces visual drift, but leave data queries, server functions, permissions, and route behavior unchanged.
- Keep calendar/business-selected colors as intentional user data and preserve third-party-required rendering boundaries.

## Out of scope
- No backend, schema, authentication, permissions, pricing, product capability, or business-logic changes.
- No redesign of public pages beyond any shared token cleanup needed to keep their current appearance unchanged.
