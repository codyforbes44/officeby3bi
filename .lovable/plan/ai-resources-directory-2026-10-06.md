# AI Resources Directory

## What you'll get
- A public **Resources** page at `/resources`, in the Electric Cyan style and built for phones first. It lists hand-picked AI tools in categories: Assistants, Writing, Images and video, Research, Developer tools, Productivity.
- Each card shows the tool's logo initial or icon, name, one-line description, category and a "Visit" button. The links open in a new tab and are marked as sponsored.
- Category filter chips and a search box.
- A short disclosure at the top: "Some links are affiliate links; 3ʙɪ may earn a commission at no cost to you." Affiliate links legally require this.
- Starting list of about 12 real tools, using plain links to their sites for now: ChatGPT, Claude, Gemini, Perplexity, Midjourney, Runway, ElevenLabs, Jasper, Grammarly, Notion AI, Cursor, GitHub Copilot. When you send your affiliate links, I'll swap them in.
- Links added in three places: the header menu (next to Integrations, including the phone menu), the footer under Company, and the signed-in app menu.

## Technical details
- `src/components/landing/resources.ts`: a typed list (`name, url, category, description, affiliate: boolean`). Updating it is a single-file edit.
- `src/routes/resources.tsx`: public SSR page with SiteHeader/SiteFooter, client-side filter and search, unique head() metadata, and canonical `https://3bi.io/resources`. Links use `rel="sponsored noopener noreferrer"` and `target="_blank"`.
- Nav links go in SiteHeader (desktop nav + bottom sheet), SiteFooter, and the AppShell menu.
- No database changes.
