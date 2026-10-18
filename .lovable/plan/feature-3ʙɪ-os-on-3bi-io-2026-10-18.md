# Feature 3ʙɪ OS on 3bi.io

## Review of os.3bi.io
3ʙɪ OS is a strong fit for a featured spot. It is the "one screen" layer on top of the five apps, so it ties the suite together instead of competing with it. What works: a clear headline, the TV/PC/phone angle, an approval-first assistant, and an honest FAQ ("not a Windows replacement yet"). Things to watch:
- Its "Get started free" button goes to the 3bi.io homepage, not straight to sign-up. Pointing it at 3bi.io/auth would lose fewer visitors.
- The TV app (LG webOS) and Windows companion should only be promoted if they're actually live.
- Its styling should match the Electric Cyan look so moving between the two sites feels seamless.

Recommendation: show OS as the **flagship tier above the five apps**, not as a sixth app.

## What to build
1. **Navigation:** add "3ʙɪ OS" to the header (desktop and phone menu) with a small "New" tag, plus a footer link. It opens os.3bi.io.
2. **Homepage feature section:** a full-width band right after the five-app overview:
   - Eyebrow "Featured", headline "3ʙɪ OS — your whole business on one screen."
   - Three points: TV launcher and remote, live PC status, approval-first assistant.
   - Device chips: TV, PC, Phone.
   - Buttons: "Explore 3ʙɪ OS" (os.3bi.io) and "Get started free" (sign-up).
   - A new cyan TV-plus-phone picture showing the OS home screen.
3. **Integrations page:** one short card saying OS brings together Mail, Calendar, Drive, Meets and Maps.

## Not included
- No changes to os.3bi.io itself (it's a separate site).
- No /products/os page for now; the link goes straight to os.3bi.io. This can be added later if you want it.

## Technical details
- Add an external "featured" entry to `products.ts` (or a separate `featured` export) so HomeSuite's five tabs stay unchanged; SiteHeader/SiteFooter render it with `target="_blank" rel="noopener"`.
- New `HomeOsFeature.tsx` section in `src/components/landing/`, phone-first, using public-electric tokens; image generated to `src/assets/os-feature.jpg`.
- Verify at 390/820/1440 with no overflow, and check that the header menu still fits on phones.
