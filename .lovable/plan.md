# Interactive Mail capability views

Turn the six labels on the public Mail page into an interactive product demonstration. Selecting a tab will replace the single static showcase with a focused, realistic 3ʙɪ Mail view.

## Experience

- Keep the section title **See it in action**.
- Replace the passive label chips with an accessible six-tab control:
  - Your own domain
  - Aliases
  - AI summary
  - Spam control
  - Attachments
  - Install
- Make the tab row horizontally swipeable on phones and fully visible across larger screens.
- Give every tab a clear selected state, keyboard navigation, and matching tab-panel semantics.
- Animate transitions subtly while respecting reduced-motion settings.

## Six product views

1. **Your own domain** — domain setup view with a verified domain, sending and incoming records, and a ready-to-use business address.
2. **Aliases** — inbox and message view showing mail received through an alias, the correct reply-from address, and recent alias history for the contact.
3. **AI summary** — opened message with a concise summary, suggested reply, and a clear user-controlled “Use this reply” action.
4. **Spam control** — Spam folder with trusted/blocked sender controls and one-click newsletter unsubscribe.
5. **Attachments** — message attachments alongside actions to preview, download, and save to 3ʙɪ Drive; compose view shows attaching from Drive.
6. **Install** — polished phone and desktop install view covering home-screen/Dock installation, notifications, and unread badge behavior.

## Presentation

- Build the views as responsive interface mockups using the existing dark, lime-accented design system rather than six new bitmap images.
- Preserve the existing Mail showcase image as the page’s background artwork, but use the interactive views as the primary demonstration in the section.
- Keep important actions large and touch-friendly on phones; avoid nested cards and horizontal page overflow.
- Use concise captions inside each panel to explain the outcome without turning the section into documentation.

## Technical details

- Add a focused reusable Mail showcase component under the public landing components and keep the Mail route responsible for its content placement.
- Extend the shared product page with an optional custom showcase renderer while preserving current Calendar, Drive, Maps, and Meets behavior.
- Use React state for selection; no backend or authenticated mailbox data is involved.
- Keep semantic colors and existing shared Button components; use Lucide icons for familiar actions.
- Verify all six tabs at phone, tablet, and desktop sizes, including keyboard selection, swipe access, reduced motion, and no sideways page scrolling.
