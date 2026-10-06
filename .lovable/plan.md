# Resources Directory — Add the Affiliate Program List

## What you'll get
- The Resources page keeps the current 12 AI tools and adds 15 new partner picks from your list, all marked as affiliate links.
- New categories alongside the existing ones: **SaaS**, **Finance** and **Biohacking**.
- Four entries from your list get a **Featured** badge and sort to the top of their group: HubSpot, Semrush, SoFi and Nootropics Depot.
- Cards show each tool's name and a plain description only — no commission rates, cookies or payout terms are displayed anywhere.
- The page headline and description change from "AI tools worth your time" to wording that covers both AI tools and partner picks, with a short "Partner picks" intro line. The existing affiliate disclosure stays.
- Category chips, search and card layout work exactly as today over the combined list.

## The 15 additions
- Featured (badge + sorted first): HubSpot (SaaS), Semrush (SaaS), SoFi (Finance), Nootropics Depot (Biohacking)
- Regular: GetResponse, AWeber, ActiveCampaign (SaaS); Interactive Brokers, Kraken, M1 Finance (Finance); Whoop, Eight Sleep (Biohacking); Ritual (Biohacking, secondary pick); iHerb (Biohacking, fallback)
- All 15 link to the tool's own site, open in a new tab, and use `rel="sponsored noopener noreferrer"` like the current affiliate links.

## Technical details
- `src/components/landing/resources.ts`:
  - Extend `Resource` with an optional `featured: boolean`.
  - Add `SaaS`, `Finance`, `Biohacking` to `RESOURCE_CATEGORIES`.
  - Append the 15 entries with descriptions written from the list's positioning (no payout figures).
- `src/routes/resources.tsx`:
  - New headline/description copy; render a "Featured" badge on `featured` entries.
  - Keep filter, search, empty state and metadata; refresh `description`/og text to match the new copy.
- No database or navigation changes — the existing header, footer and app menu links already point to `/resources`.
