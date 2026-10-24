# Make the floating video easy to unmute on phones

## Why it's hard now
On phones the player is 200px wide, so YouTube's own speaker icon is about 20px and sits in the corner, which is too small to tap reliably.

## Fix
1. **A big "Tap for sound" button of our own.** It appears over the video while the video is muted: a 44px cyan pill with a speaker icon, centered at the bottom of the video. One tap turns on sound and the pill disappears. A small speaker button is also added to the player's top bar on every device, so visitors can mute and unmute again.
2. **A slightly larger player on phones.** It grows from 200px to about 260px (at most 72% of the screen width), which is still small enough to stay out of the way.
3. **Tap to enlarge on phones.** A double-tap on the top bar switches the player to almost full width, and another double-tap shrinks it back, matching the desktop size button.

## Technical details
- Add `enablejsapi=1&origin=<site>` to the embed and control it with YouTube's iframe postMessage commands (`unMute`, `mute`, `setVolume`). No extra library is needed.
- The sound state is held in the component. The overlay pill shows only while the player is loaded and muted.
- All changes stay in `src/components/landing/FloatingVideo.tsx` and use the existing Electric Cyan styles.
- Check at 360 and 390 phone widths and on desktop that the pill shows, tapping it unmutes and hides it, and the top-bar speaker button switches sound on and off.
