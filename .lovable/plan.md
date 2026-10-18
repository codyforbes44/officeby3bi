# Match the whole app to the reference styling

The reference keeps the cyan direction but makes it darker, more saturated and more technical. This pass changes how things look across every public, guest and signed-in page. Content, layout and how things work stay the same.

## What changes visually
- **Background:** a deeper near-black navy (about #02080D), with cards and panels slightly lighter (about #07131A / #0B1A22).
- **Accent:** a brighter, more saturated cyan (about #06B6D4 for buttons, #22D3EE for highlights). Dark text on solid cyan buttons, like "Book a consult".
- **Highlighted words in headings:** a soft light-to-bright cyan gradient (like "engineering" in the reference), used where we already highlight a word.
- **Grid backdrop:** a faint cyan grid with a soft cyan glow near the top of each hero, on public and signed-in pages.
- **Small labels:** spaced-out monospace capitals in cyan (like "ENGINEERING · AUTOMATION · SECURITY") for section labels and eyebrows.
- **Contact and code-style details:** monospace text for email addresses, phone numbers, domain records and API keys.
- **Shapes:** tighter corners (about 6px) on buttons, fields and cards. Outline buttons get a thin, low-contrast border on a dark fill ("Explore services").
- **Header:** thin bottom line, logo in a small bordered tile, plain light-gray links, solid cyan main button on the right.
- **Text:** bright off-white headings, softer gray body text with good contrast.

## Where it applies
- Every public page: homepage, product pages, Integrations, Resources, Install, Business, Contact, sign-in, legal.
- Guest pages: booking, booking manage, shared files, meeting lobby, Maps.
- Signed-in apps: Mail, Gmail, Form messages, Domains, Settings, Calendar, Drive, Meets, Admin, Welcome; plus dialogs, drawers, menus, toasts.
- The error page shown when a page fails to load, which still uses old light colors.

## Not included
- No copy or layout changes (the reference's words and nav items are not copied).
- Social preview images and the logo stay as they are; they can be refreshed later if the new cyan looks different.
- Email content previews stay isolated and untouched.

## Verification
- Walk all public, guest and signed-in pages at phone, tablet and computer sizes: check contrast, no sideways scrolling, no errors.
- Spot-check buttons, fields, tabs, dialogs and focus outlines against the reference.
- Clean build; existing tests pass.

## Technical details
- Update OKLCH tokens in `:root`, `.public-electric`/`.home-electric` and `.secure-electric` in `src/styles.css` (background, card, primary, ring, border, muted, sidebar); set `--radius` to ~0.375rem.
- Add `--font-mono` (JetBrains Mono, loaded via `<link>` in `__root.tsx`) and utilities `eyebrow` (mono, uppercase, tracking ~0.3em, primary) and `home-gradient-text` as a cyan gradient with background-clip text.
- Strengthen `.home-signal` grid and add a radial top glow token; reuse in secure shell.
- Sweep components for hard-coded colors (`rg` for `text-white`, `bg-black`, hex values, `lime`) and replace with tokens; apply `eyebrow` to existing eyebrow labels and `font-mono` to email/phone/DNS/key text.
- Restyle `src/lib/error-page.ts` inline CSS to the dark palette.
- Update the AGENTS.md theme rule if wording changes; save the new palette to project memory (replacing the outdated lime/Sora note).
