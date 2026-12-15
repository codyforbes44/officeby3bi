# Animated homepage share preview

## Goal
Create and implement a polished animated link preview for `https://3bi.io/`, using the homepage’s own visual identity. Keep the homepage, application behavior, and security fixes unchanged.

## Confirmed current state
- The homepage in `src/routes/index.tsx` uses a dark background, cyan accents, the existing background image, and an animated five-app workflow.
- Its headline is “Your local AI team, here to make it simple.”
- Its route head already contains a title, description, self-referencing canonical and Open Graph URL, plus `https://3bi.io/og.jpg?v=13` as the still image. It has no video metadata.
- The current commit is `8b34bb3`, including the dependency security pass.

## Visual direction
A seamless five-second loop: the homepage’s cyan workflow moves through Calendar, Meets, Drive, Maps, and Mail, with a restrained background glow. Keep the page’s recognizable visual composition and existing headline; add no captions, title cards, invented visuals, or audio. Frame the motion so it remains clear at link-preview size, with generous safe margins and no cropped headline.

## Implementation order
1. Capture and inspect only the public homepage at the local preview server. Refine the framing for a 1200 × 630 share preview without changing the live page layout.
2. Use the animated-preview rendering agent with `http://localhost:8080`, route `/`, and an output directory under `/mnt/documents/videos/`. Request a seamless 3–6 second loop, targeting five seconds, with continuous visible motion from the homepage’s own visuals.
3. Inspect the resulting clip, including the first/last-frame transition and thumbnail readability. Encode as H.264, yuv420p, no audio, fast-start MP4, under 1 MB. If rendering would require paid generative media, obtain any required spending approval first; do not generate speculative footage.
4. Upload the MP4 as a project asset and save its pointer at `src/assets/og-preview.mp4.asset.json`. Preserve the existing still-image fallback rather than replacing it unnecessarily.
5. Extend only the homepage’s existing route head with absolute `og:video` and `og:video:secure_url` URLs, `video/mp4` type, and 1200 × 630 dimensions. Resolve the uploaded asset URL correctly and avoid duplicate metadata.
6. Verify the served homepage HTML includes the video metadata and unchanged still-image tags; verify the asset is publicly reachable with the correct media type. Check the homepage visually, run the required typecheck/build checks and existing tests, and commit the changes.

## Technical details
- Use the supplied animated-link-preview workflow and Lovable asset upload tooling; do not add an autoplay video to the homepage or introduce dependencies.
- Keep title and description in the route’s `meta` array and canonical on the leaf route.
- Do not touch accounts, private Mail/Drive content, forms, security protections, database, domains, DNS, or settings.
- Add a still extracted from the clip only if inspection reveals that the existing fallback cannot be used; any replacement must be 1200 × 630 and a few hundred KB.

## Acceptance criteria and limitations
- Smooth loop, legible composition, no visible jump, no audio, correct encoding, and MP4 under 1 MB.
- Homepage HTML exposes a direct public MP4 URL and retains a still image for other sharing apps.
- No homepage behavior change or regression in the existing checks.
- Apple Messages is the intended animated-preview client; other apps keep the still image. Actual Messages playback cannot be confirmed solely in the local browser.
- Implementation stays in preview. Do not publish automatically. The live URL and newly shared links receive the new metadata only after a separate publish; sharing apps may then need to fetch it again.
