# Homepage refactor around the new animated hero

## What the review found (from the current page code)
- The hero's main heading is the brand mark "3ʙɪ" at a very large size. The sentence that actually sells the product ("A more connected way to run your business.") is secondary, so search engines and first-time visitors see a logo word instead of a promise.
- The animated workflow (Calendar → Meets → Drive → Maps → Mail) plays behind the hero, but nothing on screen explains it. Visitors see moving icons without knowing they are watching one booking flow through all five apps.
- On phones, the workflow icons sit near the left and right edges at the same height as the headline and domain field, so they can crowd the text.
- There is no visible "Sign in" or "See the apps" option in the hero. The domain box is the only action.
- The page has no proof points (what is live, how setup works, who it's for) until well below the first screen.
- The closing call-to-action reuses the hero picture at low strength, which makes the page feel repetitive.

## What to build
1. **Hero rewrite**
   - Main heading becomes the promise: "Your business, connected — mail, bookings, files, meetings and maps on your own domain." The large "3ʙɪ" stays as a smaller brand line above it.
   - A caption under the animation, in sync with the pulse: "Booked → Met → Saved → Arrived → Followed up". Each word lights as its app icon glows, so the motion tells a story.
   - Two actions: the domain box (main) and a secondary "See the five apps" link. A small "Already a customer? Sign in" link goes underneath.
   - The bullets stay: Free to start · No card required · No domain transfer.
2. **Phone layout for the animation:** on phones, the workflow moves into a slim strip below the domain box instead of sitting behind the text. Tablets and computers keep the full background scene.
3. **Trust strip right after the hero:** five app chips with a "Live" mark, plus "Works with Google, Apple & Outlook invites" and "Your domain stays with your provider".
4. **Section order tightened**
   - Five apps (tabs) come first, then 3ʙɪ OS.
   - Next, "Better together", which reuses the same five steps as the hero caption so the story repeats on purpose.
   - Then the example day, then setup in 3 steps, then FAQ.
   - Privacy and phone install get their own short two-card row.
5. **Closing call-to-action:** the repeated hero picture is replaced with a clean cyan glow panel. The domain box and the product links stay.
6. **Copy and metadata:** a light edit for shorter sentences. The browser-tab title and description get updated to match the new heading.

## Not changing
- The domain box hand-off to sign-up.
- The calendar./drive./meet./maps. address redirects.
- The cyan styling, the fonts, the product images and the FAQ answers. FAQ answers are only edited for length.

## Technical details
- `src/routes/index.tsx`: the h1 becomes the value sentence, the brand becomes a `p`, and the hero CTAs are restructured. A new `HomeTrustStrip` goes inline or into `src/components/landing/`. The CTA section drops the `heroBg` image and uses the `--gradient` tokens instead.
- `HeroWorkflow.tsx`: export the step labels and add a `HeroWorkflowCaption` that uses the same 10s timing (CSS animation-delay `i*2s`). Add a `variant="strip"` for below md, which hides the absolute phone scene.
- `src/styles.css`: add a caption highlight keyframe in sync with `hero-node`, and a reduced-motion fallback that keeps everything lit.
- Verify with Playwright at 390/820/1440: no overflow, the hero fits the first screen on phone, and the caption and nodes stay in sync. Also check the domain hand-off to /auth, run the existing routing test, and confirm a clean build log.
