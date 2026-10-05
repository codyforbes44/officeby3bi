# Interactive Drive capability views

Turn the six labels on the public Drive page into an interactive, phone-first product demonstration matching the new Mail and Calendar experiences. Selecting a tab will replace the static showcase with a focused, realistic 3ʙɪ Drive view.

## Experience

- Keep the section title **See it in action**.
- Replace the passive labels and image with an accessible six-tab control:
  - Previews
  - Share links
  - Passwords & expiry
  - Team access
  - Big uploads
  - Works with Mail
- Make the tabs horizontally swipeable on phones, a compact grid on tablets, and one row on desktop.
- Give every tab a clear selected state, keyboard arrow/Home/End navigation, and matching tab-panel semantics.
- Use subtle transitions and respect reduced-motion settings.

## Six Drive views

1. **Previews** — a Drive file browser beside an in-app PDF/photo/video preview, showing that common business files open without downloading.
2. **Share links** — a selected file with a public-link panel, copy action, download control, and a clear “no account required” recipient view.
3. **Passwords & expiry** — protected-link settings showing password access, an expiry date, and downloads switched off, plus the visitor unlock screen.
4. **Team access** — a folder access panel with owner, editor, and viewer roles for 3ʙɪ teammates and clear permission controls.
5. **Big uploads** — a resumable upload queue with file progress, paused/continuing states, connection recovery, and the current 5 GB per-file limit.
6. **Works with Mail** — side-by-side Mail and Drive flow showing attachment from Drive and one-tap saving of a received attachment back to Drive.

## Presentation

- Build responsive interface mockups with the existing dark and lime design system rather than generating six new images.
- Keep the current Drive showcase image as the hero background artwork; the interactive views become the primary demonstration below.
- Use touch-friendly controls, stable panel dimensions, semantic design tokens, shared Button components, and Lucide icons.
- Keep copy concise and limited to capabilities already present on the Drive page; do not add pricing or storage-total claims.

## Technical details

- Add a dedicated Drive showcase component under the shared landing components, following the accessible tab pattern established by Mail and Calendar.
- Pass it through the existing `showcaseContent` extension on the shared Product page, leaving other product pages unchanged.
- Keep the demonstration presentation-only with local React selection state; no backend, uploads, or real user files are involved.
- Verify all six tabs at phone, tablet, and desktop sizes, including click and keyboard selection, swipe access, reduced motion, no console errors, and no sideways page overflow.
