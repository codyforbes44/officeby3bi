# Showcase image as hero background on product pages

Applies to Mail, Calendar, Drive, Meets and Maps product pages.

## What changes
- Each page's top section uses that product's "See it in action" picture as a full-bleed background behind the headline, matching the homepage style: dark overlay so text stays readable, soft fade into the page below, and the same slow, gentle "breathing" motion (frozen for users who turn off motion).
- Phones: picture sits behind the text, more strongly dimmed and anchored to the right so the headline and domain box stay crisp.
- Tablet/desktop: overlay is darker on the left (text side) and lighter on the right so the picture shows through.
- The existing "See it in action" section further down stays, so the labeled full picture is still viewable clearly.
- Live-now note, buttons and domain/try-it box unchanged.

## Technical details
- `ProductPage.tsx` hero: when `showcase` is set, render layered backdrop (`hero-pulse-image` bg-cover layer using `showcase.src`, scrim gradient using theme tokens `from-background`, bottom fade, `hero-pulse-glow` gradient); `overflow-hidden` on section. Covers Mail, Calendar, Drive, Maps.
- `products.meet.tsx`: same backdrop in its custom hero using the imported `meet-showcase.jpg`.
- No new images; verify at 390/820/1440 for legibility and no sideways scroll.
