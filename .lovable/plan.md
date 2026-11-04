# Fix the "Organize with Muse" window and include every message

## Problems
- The window has a height limit but isn't laid out as a column, so a long list of suggestions gets cut off instead of scrolling. The Apply buttons can end up off-screen too.
- Only the newest 200 messages in a folder are sent to Muse. The "Analyze N messages" count also only covers messages loaded on screen so far.

## Changes
1. **Scrolling:** the title stays pinned at the top and the Apply/Cancel buttons at the bottom. The options and suggestions in between scroll on phone and desktop.
2. **Whole folder:** Muse reviews every message in the folder (or mailbox), working through it in groups of 100. A progress line ("Analyzing 300 of 742…") shows while it runs. All suggestions then appear together for review.
3. **Accurate count:** the window shows the folder's real total. Selecting specific messages still organizes only those, with no 200 cap.
4. **Review helpers:** "Select all / none" plus a "N of M selected" counter for long lists. Approved changes are applied in groups of 200 so large plans don't fail.

## Technical details
- `MuseOrganizer` in `src/routes/_authenticated/mail.$folder.tsx`:
  - Make `DialogContent` `flex flex-col`, with header and footer as `shrink-0` and the body as `min-h-0 flex-1 overflow-y-auto`.
  - Get the total with a `count: "exact", head: true` query.
  - Loop over batches on the client: call `planMailOrganization` with `offset`/`limit` (or with id chunks when messages are selected) and merge the results.
- `planMailOrganization` in `src/lib/mail.functions.ts`:
  - Accept `offset` and `limit` (max 100) and use `.range()` with a stable order (`created_at`, `id`).
  - Raise the `ids` max to 100 per call.
  - Return `{ suggestions, scanned }`.
- `applyMailOrganization`: the client sends approved items in chunks of 200 and sums the moved/categorized counts.
- Check: Playwright at 390px and 1405px confirms the suggestion list scrolls and the buttons stay visible.
