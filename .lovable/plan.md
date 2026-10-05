# Interactive Meets capability views

Turn the six labels in **See it in action** into an interactive, phone-first Meets demonstration. Each tab will open a realistic product view while the current showcase artwork remains behind the page headline.

## Experience

- Replace the passive labels and static image with six accessible tabs:
  - HD video
  - Guest links
  - Screen share
  - Live captions
  - Recordings to Drive
  - AI notes
- Make tabs swipeable on phones, a compact grid on tablets, and one row on desktop.
- Support click, touch, Arrow keys, Home, and End with clear selected states and matching tab panels.
- Add restrained transitions and respect reduced-motion settings.

## Six Meets views

1. **HD video** — an active four-person call with speaker/grid cues, call quality, microphone/camera controls, reactions, and adaptive connection status.
2. **Guest links** — a host share panel beside the guest pre-join experience, showing no account or download required and the waiting-room approval flow.
3. **Screen share** — a shared presentation with presenter strip, sound-sharing indicator, participant reactions, and host controls.
4. **Live captions** — an active call with readable live dialogue, current speaker attribution, caption controls, and transcript status.
5. **Recordings to Drive** — recording controls and elapsed time leading to a completed file in the host’s **Meet Recordings** Drive folder, ready to preview or share.
6. **AI notes** — the post-call result in 3ʙɪ Mail with summary, decisions, action items, transcript, and recording links.

## Presentation

- Build the views from responsive interface elements using the existing dark and lime system, shared buttons, semantic color tokens, and Lucide icons.
- Keep controls touch-friendly and panels dimensionally stable across screen sizes.
- Use concise copy based only on capabilities already described on the Meets page; do not add unsupported meeting or AI claims.
- Preserve the existing Meets hero, features, comparison, pricing, questions, and signup sections.

## Technical details

- Add a dedicated Meets showcase component following the accessible tab pattern already used by Mail, Calendar, and Drive.
- Replace only the current static showcase block in the custom Meets page with that component.
- Keep all demonstrations presentation-only with local React selection state; they will not create rooms, record calls, or process real media.
- Verify every tab at phone, tablet, and desktop sizes for touch/click and keyboard selection, no sideways overflow, reduced-motion support, clean console, and successful compilation.
