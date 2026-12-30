# Footer links-only review

## Scope
Review every footer menu item and correct only demonstrated link problems. Keep all service content, repeated sections, labels, styling and branding unchanged, as Cody selected “Links only.”

## Confirmed structure
- `SiteFooter.tsx` is the shared public footer, with Products, Ʒʙɪ, Services, Company and Legal groups, plus home and contact links.
- The six service links pass separate slugs to `/services/$slug`: `ai-setup`, `websites`, `custom-apps`, `automation`, `security` and `social`.
- The service page selects its content using that slug. Shared layout is not evidence of a broken link and will not be changed.
- Product destinations and the internal footer destinations have corresponding route files. “Start free” passes `mode=up` to the sign-in page.

## Review and corrections
1. Check every footer item in the running preview at desktop and phone sizes. Click internal links and confirm the resulting URL and intended page, including navigation between service pages without a reload and browser back navigation.
2. Confirm the five product destinations, all six service destinations, company pages, legal pages, home link and free-account destination. Verify that no obsolete Team or hidden local-page links appear.
3. Check both external website links for successful navigation and appropriate new-tab behavior. Inspect email, abuse-report, call and text destinations without sending messages or opening a call.
4. Fix only links that demonstrably open the wrong destination, fail to navigate, omit required destination parameters, or are inaccessible to keyboard users. Preserve working links. If the checks reveal no problems, make no application changes and report that result plainly.

## Technical details
- Any necessary edits stay in the shared footer or its existing destination definitions. Do not introduce another footer or reorganize the site.
- Keep internal navigation using TanStack `Link` and service links using explicit slug parameters.
- Keep official contact destinations sourced from `BRAND`.
- Do not modify service copy, forms, data, permissions, dependencies, domains or DNS.

## Verification and completion
- Record desktop and phone navigation results for every footer destination; include keyboard activation and service-to-service navigation.
- Do not submit forms, send email, create accounts, or alter private content during checks.
- If application files change, run the existing test suite, read the latest build check, and repeat the affected browser checks before committing.
- Report each correction, or explicitly state that no broken links were found and no application changes were needed. Distinguish website-link checks from unexercised operating-system email, call and text handling.
- Preview only; do not publish.