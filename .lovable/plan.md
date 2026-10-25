# Projects page: 7 real projects with share images

## What changes
- /projects lists all 7 sites. Each card uses that site's own share image as its picture.
- **Featured on top:** Browser (Builder) and SixVox get large side-by-side cards with a "Featured" label. They stack on phones.
- **The rest:** YouCut, Eskimo Snow, LinkDen, Cookin' with Woody and Woody Ford go in a grid below.
- Each card shows the picture (1200×630 ratio), the name, a one-line summary taken from the site's own description, the web address, and a link that opens the site in a new tab.
- Pictures load lazily with fixed sizes so the page doesn't jump while loading. If a picture fails to load, the card shows the current initials block instead.

## Projects
| Project | URL | Image |
|---|---|---|
| Browser — Builder (featured) | browser.3bi.io/app/ | browser.3bi.io/og-image.jpg |
| SixVox (featured) | sixvox.3bi.io | sixvox.3bi.io/og-home-2026-10.jpg |
| YouCut | youcut.lovable.app | its share image (hosted on Google Storage) |
| Eskimo Snow | eskimosnow.me | Unsplash smoothie photo |
| LinkDen | linkden.me | linkden.me/linkden-og.jpg |
| Cookin' with Woody | letscook.woodyford.me | madillcooks.woodyford.me/og-image.jpg |
| Woody Ford | woodyford.me | woodyford.me/assets/og-home-…jpg |

## Technical details
- Expand `PROJECTS` in `parent.ts` with `{ name, summary, href, image, host, featured? }`.
- `projects.tsx` renders the featured pair, then the grid, using semantic tokens. Update the head description to name the work. Leave og:image out, because there is no single page hero image.
- Check at 390, 820 and 1440 for overflow and to confirm the images load, then confirm the build is clean.
