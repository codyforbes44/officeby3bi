# Animated workflow hero background

Turn the homepage hero background into a slow, elegant "workflow in motion" scene: five app nodes (Mail, Calendar, Drive, Meets, Maps) connected by cyan signal lines, with a pulse of light travelling along the path booking → meeting → recording → directions → follow-up email, then looping.

## What visitors see
- The existing cyan background image stays, slightly dimmer.
- On top, a faint network of five glowing nodes with thin connecting lines, placed around the edges so the headline and domain field stay clear and readable.
- A light pulse travels node to node (about 10 seconds per loop); each node softly brightens as the pulse arrives, showing work flowing smoothly from one app to the next.
- Tiny icons for each app sit inside the nodes; no text, so nothing competes with the headline.
- On phones, a simpler vertical path along the sides with fewer effects.
- With reduced-motion settings, the scene is shown still, with all nodes lit.

## Technical details
- New presentational component `src/components/landing/HeroWorkflow.tsx`: an inline SVG (`aria-hidden`, `pointer-events-none`) with node circles, paths, and an animated dash/stroke-offset "signal" plus staggered node glow, all CSS keyframes in `src/styles.css` using semantic tokens (`--primary`, `--foreground`).
- Separate desktop and phone path layouts via `md:` visibility; `preserveAspectRatio` for stable sizing, no layout shift.
- Insert it into the hero backdrop layers in `src/routes/index.tsx` between the image and scrim; keep existing `hero-pulse-image` breathing.
- `@media (prefers-reduced-motion: reduce)` disables animations.
- Verify at 390 / 820 / 1440 with Playwright: text contrast, no overflow, no console errors, clean build.
