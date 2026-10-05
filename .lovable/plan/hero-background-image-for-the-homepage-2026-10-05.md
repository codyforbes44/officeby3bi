# Hero background image for the homepage

Create a "perfect" hero background for 3bi.io: an abstract lime-glow scene (user-chosen style) laid full-width behind the entire hero — headline, domain box and the app-preview panel — while keeping every piece of text crisp.

## Direction (confirmed by the user)
- **Style:** Abstract — dark charcoal base with soft lime light blooms and a faint grid of light. No objects, no people, no text.
- **Placement:** Full-width, behind the whole hero section, kept very dark so the lime headline, the domain field, the app tab bar and the preview mock stay readable.

## What to build
1. **Generate the image** with the image generator: 1920x1080, dark charcoal (`oklch(0.16 0.012 260)`-like base, #12141a range) with soft lime (primary `oklch(0.88 0.19 125)` / #b8f03c range) radial light blooms and a very subtle grid of thin light lines; lots of dark negative space on the left where the headline sits; vignette toward the edges. No lettering. Saved to `src/assets/hero-bg.jpg` and imported into the homepage.
2. **Wire it into `src/routes/index.tsx`**: replace the hero's existing `--gradient-hero` overlay div with a layered background —
   - the image as a cover-positioned layer,
   - a dark scrim gradient on top (stronger on the left/bottom, lighter at the top-right) so the existing text passes contrast,
   - the existing lime gradient retained as a final touch layer so the current look still reads through.
   Respect `prefers-reduced-motion` (the background is static anyway) and keep `aria-hidden` on all decorative layers.
3. **Performance**: compress the export so it stays light (target well under ~250 KB at 1920px wide), load it lazily-safe as a plain imported asset (no extra network hops), and make sure nothing in the hero renders as a heavy `<img>` that shifts layout.
4. **Fallback**: a CSS gradient stack behind the image so phones on slow connections see the right colors before the image arrives, and no change to the calendar./drive./meet./maps. host redirect or the localStorage domain handoff.

## Verify
- Playwright screenshots of the hero at 390px (phone), 820px (tablet) and 1440px (desktop): image visible, headline/label/domain box/preview panel all readable (good contrast), nothing sideways-scrolling, no layout shift above the fold.
- Check `/tmp/observability/build-errors.log` shows a clean build.
- Optional follow-up if the first render feels weak: one refinement pass with `imagegen--edit_image` (e.g. "make the lime blooms softer and the grid fainter") before re-verifying.
