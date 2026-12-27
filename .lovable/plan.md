# Remove the Team page and public Snow/team references

## Scope
Remove the Team page and its navigation links. Remove public references to Snow and replace public team wording with neutral wording about 3BI, people, collaborators or the business, without changing features.

The current code includes `/team`, header/footer links, a Snow/Team roster in the shared public catalog, roster tests, and team wording across contact, integrations, business, local pages and product demonstrations. Public examples also include the name Jessica Snow and the separate Eskimo Snow portfolio entry.

## Changes
1. Delete the `/team` page rather than hiding it. Its old address will use the existing not-found behavior, with no replacement team page.
2. Remove Team links from desktop and mobile navigation and the footer. Confirm `/team` no longer appears in the sitemap.
3. Remove the unused Snow/Team roster and related type from the shared catalog, and remove tests that require that roster.
4. Remove Snow references from public content, including fictional demonstration names and the Eskimo Snow portfolio entry and its metadata mention. This removes only the website listing, not the external business or website.
5. Replace public team wording in descriptions, headings, FAQs, service copy, demonstrations and the setup quiz with neutral alternatives. Preserve sharing permissions, meeting functionality, contact delivery and the quiz’s existing options and behavior.
6. Update the adviser’s business description so it no longer describes 3BI as a team; leave its security and recommendation rules unchanged.
7. Exclude Snow and the team milestone from any future year-in-review draft. Carousel production remains paused.

## Verification
- Search public content and metadata for remaining Snow/team references and `/team` links.
- Run the full existing test suite and check the latest typecheck/build results.
- Check homepage, navigation, footer, contact, business, integrations, product demonstrations and quiz on desktop and phone.
- Confirm `/team` returns the existing not-found page and is absent from the sitemap.

## Boundaries
Preview changes only; do not publish. No database, mailbox, account, connection, external service or permission changes. Do not delete private user content containing these words. Leave unrelated branding and layouts intact.

## Technical details
Let TanStack regenerate its route inventory after removing the route; do not edit generated route files manually. Preserve the independent services/tools/project catalog entries except the explicitly removed Snow listing. Update references and imports together so route deletion does not leave broken links or build failures.
