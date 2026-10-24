# New homepage hero message

Swap the homepage hero text for the new local-AI message. Everything else on the page stays the same.

## New hero content
- Small label (kept): "Durant, OK · Local AI resources"
- Main heading: "Your local AI team — here to make it simple." ("here to make it simple" in cyan)
- Supporting line: "Curious about AI but not sure where to start? We help businesses around Durant and beyond set it up, learn it, and actually get time back. Friendly help, real tools, no hype."
- Main button: "Get started free" opens the Get started page (quiz and AI advisor).

## Removed from the hero
- The big "Office by Ʒʙɪ" text, the "Your domain. Your workspace." line, the old mail/bookings heading and the "Five apps, one account" line.
- The domain sign-up box moves out of the hero. It stays in the closing section at the bottom of the page, so sign-up still works there.

## Kept
- The animated workflow background, the "Call or text 580-238-4777" line, the "Already a customer? Sign in" link and the "See the five apps" link.

## Technical details
- Edit only the hero `<section>` in `src/routes/index.tsx`. The H1 becomes the new heading, so the page still has exactly one H1.
- Update the homepage `head()` title and description to match the local AI message. The share image stays unchanged.
- Check at 390 and 1440 widths for overflow, then confirm the build is clean.
