# Share image for the full five-app 3ʙɪ Suite

## Why
The current share image shows only four apps (Mail, Calendar, Drive, Meets) and its footer reads "Mail · Calendar · Drive · Meets". Maps is missing. Only the homepage and sign-in page set a share image. Every product page falls back to a screenshot.

## What changes
1. **New suite image (1200x630):** keeps the dark charcoal and lime style, the logo, and the headline "Your business, on your own domain." On the right, five app tiles replace the four: Mail, Calendar, Drive and Meets as small tiles, plus a new Maps tile showing a lime route line between two pins. The footer becomes "Mail · Calendar · Drive · Meets · Maps — 3bi.io". The left edge keeps generous margins so crops in iMessage, WhatsApp and LinkedIn don't cut the text.
2. **One image per product page (1200x630, same style):** each has the logo, the product name, a short headline and a large preview of that app.
   - Mail: "Email on your own domain."
   - Calendar: "Bookings that fill themselves."
   - Drive: "Your files, privately shared."
   - Meets: "Video meetings that take their own notes."
   - Maps: "Help customers find you."
3. **Wire them up:** the homepage and sign-in page use the new suite image, and each /products page uses its own image.
4. **Check:** confirm each image is 1200x630, under about 300 KB, with nothing cut off at the edges, and that every page lists the correct image.
5. **Back up:** the old image is kept as a backup.

Link previews only update after you press Publish. Apps that already cached the old preview may keep showing it for a while.

## Technical details
- Generate with imagegen (premium, for legible text), then resize to exactly 1200x630 with magick and save as `public/og.jpg` and `public/og-{mail,calendar,drive,meet,maps}.jpg`. Move the current file to `public/og-suite4-old.jpg`.
- `productHead()` in `ProductPage.tsx` gets an `image` argument that emits og:image, twitter:image, width/height and `summary_large_image`. Products whose head doesn't go through it (meet, maps) set the tags directly.
- Absolute URLs `https://3bi.io/og-*.jpg?v=5`. Bump the version on the index and auth pages.
