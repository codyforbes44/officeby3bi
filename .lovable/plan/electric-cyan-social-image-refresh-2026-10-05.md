# Electric Cyan social image refresh

## Goal
Replace the lime-era social previews with a cohesive Electric Cyan image family that matches the current 3ʙɪ public and signed-in experience.

## Image set
- Rebuild the main 3ʙɪ suite preview around Mail, Calendar, Drive, Meets and Maps.
- Rebuild dedicated previews for Mail, Calendar, Drive, Meets, Maps and Integrations.
- Keep each product’s real use case visually recognizable through polished interface scenes rather than generic decorative artwork.
- Use the established charcoal surfaces, electric cyan accent, bright neutral type and technical grid treatment.
- Preserve the current product messaging, while correcting the brand styling to “3ʙɪ”.

## Delivery and metadata
- Export every social image at exactly 1200×630 with compressed web-friendly JPEG output.
- Replace the current public OG assets without changing visible page imagery.
- Update cache-versioned `og:image` and `twitter:image` references for the homepage, product pages, Integrations, Business, Contact and sign-in where those pages reuse the suite artwork.
- Keep authenticated pages private and avoid adding social previews to utility, booking, shared-file or legal pages unless they already intentionally use one.
- Verify each route emits matching Open Graph and Twitter image URLs, dimensions and page-specific titles/descriptions.

## Validation
- Inspect every finished image for legible text, safe cropping and accurate app representation.
- Confirm image dimensions and file sizes are suitable for major social platforms.
- Check the homepage and all public product pages after rendering, then confirm a clean build.

## Technical details
- Generate the image family with premium text fidelity and a shared art direction.
- Keep route metadata in each TanStack route’s `head()` definition and preserve existing canonical behavior.
- The updated previews will appear on live URLs after the next publish; social platforms may retain their previous cached preview until they re-fetch it.
