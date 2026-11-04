# Fix scrolling in mail folders

## Problem
- The message list panel can grow taller than the screen instead of scrolling, so lower messages get cut off (the list column has no height limit set).
- Each folder only loads the newest 200 messages, so older ones never appear even when scrolling works.

## Changes
1. Message list column: constrain its height to the screen so the list scrolls inside it on phone, tablet and desktop (also the reader pane, so long emails scroll).
2. Load more: when you scroll near the bottom of a folder, fetch the next 100 older messages automatically, with a "Load more" button as a fallback and a small "All messages loaded" note at the end.
3. Search and category filters keep working across loaded messages; live updates still add new mail to the top.

## Technical details
- `src/routes/_authenticated/mail.$folder.tsx`: add `min-h-0` to the list `section` and reader `section`; ensure the wrapper between `main` and the sections is `flex min-h-0 flex-1`.
- Replace `.limit(200)` with paginated `.range()` (page size 100) via an IntersectionObserver sentinel at the end of the `ul`; append pages, dedupe by id.
- Verify with Playwright at 390px and 1405px on a folder with more than 200 messages: scroll to bottom, confirm older messages load.
