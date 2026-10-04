# Mobile-first refresh of 3ʙɪ Mail

Right now the mailbox, Domains page and sidebar have no layout for small screens: they assume a wide desktop window. This plan rebuilds them phone-first, then scales them up for tablet and desktop. All existing features stay the same.

## What users will see

**Phone (main focus)**
- Mailbox opens as a single full-width list. Tapping an email opens it full screen, with a back arrow.
- The sidebar (folders, addresses, domains) becomes a slide-out menu opened from a menu button at the top.
- A floating "Compose" button sits bottom-right, within easy thumb reach.
- Compose opens full screen, with large From/To/Subject fields and Send in the top bar.
- Email actions (reply, forward, archive, delete, summarize) sit in a bottom bar on the open email. Less common actions go in a "More" menu.
- Domains page: list of domains first. Tapping one opens its records, addresses and aliases. DNS values wrap and each has a big copy button.
- Every button and tap target is at least 44px. Text is never smaller than 16px in fields, so phones don't zoom in when you type.

**Tablet**
- Two columns: email list plus the open email. The sidebar opens as a slide-out menu.

**Desktop**
- Three columns: sidebar, list, open email. Same as today, but tidier.

**Everyone**
- Keyboard navigation, visible focus outlines, screen-reader labels on icon buttons, and proper heading order.
- Loading placeholders instead of blank screens. Friendly empty states ("No mail in Archive"). Clear error messages with a retry option.
- Respects the phone's notch and home bar, and the "reduce motion" setting.
- Can be installed to a phone's home screen with the 3ʙɪ icon.

## Technical details

- Shared `useIsMobile`/breakpoint hook; Tailwind mobile-first classes (base = phone, `md:` tablet, `lg:` desktop).
- `AppShell`: `Sheet`-based drawer below `lg`, persistent sidebar at `lg+`; sticky top bar with safe-area padding (`env(safe-area-inset-*)`), `viewport-fit=cover` in root head.
- `mail.$folder.tsx`: split into `MailList`, `MailReader`, `MailToolbar` components; selected email held in a `?id=` search param so back button/deep links work; list hidden on mobile when an email is open.
- `ComposeDialog`: `Drawer`/full-screen on mobile, dialog on desktop; FAB component.
- `domains.tsx`: split into `DomainList`, `DomainDetail`, `DnsRecordRow`, `AliasSection`; `?d=` drives mobile master/detail.
- Accessibility: aria-labels, `focus-visible` rings, semantic `nav`/`main`/`header`, label-input association, 44px min targets, 16px input font.
- Skeletons, empty states, error boundaries per route (`errorComponent`); toasts for actions.
- Web manifest + theme-color + apple-touch-icon; per-route `head()` audit (auth, welcome, mail, domains).
- Performance: memoized list rows, lazy-load the email reader iframe and the AI panel, image `loading="lazy"`.
- No changes to the backend, mail sending, domains logic or the data stored.
- Verify with Playwright screenshots at 375, 768 and 1280px widths, signed in.
