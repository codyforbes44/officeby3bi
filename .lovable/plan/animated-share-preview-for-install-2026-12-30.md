# Animated share preview for /install

## Goal
Create and implement a polished, silent, five-second animated link preview specifically for https://3bi.io/install. Pair it with a matching still image for sharing services that do not play video.

## Current page
The public /install route already contains the Connected orbit logo, an illustrative phone inbox, five app icons, and the wording “Five apps. One icon.” and “Download 3ʙɪ”. Its head defines its title, description, canonical URL and og:url, but does not define a page-specific og:image or og:video. The homepage already has its own animated preview; leave it untouched.

## Creative direction and storyboard
Use the page’s dark Electric Cyan look, Space Grotesk/DM Sans typography, exact approved Connected orbit artwork, and existing illustrative phone—not private mail or account screenshots. Compose for a wide share card, with large readable page wording on the left and the phone on the right. Keep the first frame complete and usable as a still image.

| Time | Motion |
| --- | --- |
| 0–1.5 seconds | The completed phone and logo are visible immediately. The phone floats gently as a cyan highlight travels around its edge. |
| 1.5–3 seconds | A restrained cyan highlight passes across the five app icons; the logo’s gold nodes brighten. Keep all text steady and readable. |
| 3–5 seconds | The light softens and the phone returns to its opening position. Close the cycle without a cut or visible jump. |

Exact prominent text: “Five apps. One icon.” and “Download 3ʙɪ”. The existing phone illustration may retain its visible interface labels. No added captions, title cards, prices, narration, music, fake installation interactions, or app-store claims.

## Implementation
1. After approval, use Animate Agent with the approved storyboard, existing artwork and http://localhost:8080/install. Animation uses workspace credits; its total cost cannot be predicted in advance.
2. Render a 1200×630, five-second, seamless-loop MP4: H.264, yuv420p, faststart, no audio track, under 1 MB. Save the render under /mnt/documents/videos/install-share/ and inspect the opening frame, intermediate frames and loop boundary. Keep lettering and phone details sharp at thumbnail size.
3. Extract a matching 1200×630 JPEG from the complete opening composition. Upload the MP4 and JPEG through lovable-assets as new install-specific asset pointers, without replacing existing homepage assets.
4. Update only src/routes/install.tsx sharing metadata: og:image, image dimensions/alt text, twitter:image, and the five og:video properties (URL, secure URL, type, width, height). Use absolute HTTPS asset URLs rooted at BRAND.website; retain the existing install title, description and canonical URL.
5. Do not add an autoplay video to the page itself or change installation behavior, navigation, icons, branding or other pages.

## Verification
- Inspect the render visually at full size and small share-card size; verify duration, dimensions, codec, pixel format, audio absence, file size and faststart with ffprobe/file inspection.
- In the preview browser, load /install while signed out and confirm the page still works and its served HTML has one correct instance of each video tag, its matching still image, and the correct canonical URL.
- Request both assets to confirm successful responses, correct media types and valid file contents.
- Confirm the homepage’s existing video and still metadata remain unchanged.
- Read the current build-check result and run the existing test suite with capped workers. Fix errors caused by this change.

## Boundaries and delivery
No database, accounts, private content, domains, DNS, dependencies or publishing changes. Deliver the MP4 and matching still for review and implement their preview metadata. The live /install link gets the new preview only after publishing. Apple Messages may play the video; other services generally use the still. Device playback and third-party caching are not guaranteed and will be reported as untested unless actually checked.
