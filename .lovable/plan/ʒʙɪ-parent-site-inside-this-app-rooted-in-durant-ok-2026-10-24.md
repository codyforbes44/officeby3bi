# Ʒʙɪ parent site inside this app, rooted in Durant, OK

The current homepage stays as it is. It gets Durant/Texoma local references. A full set of Ʒʙɪ parent-brand pages, modeled on https://3bi.io, is added around it.

## Homepage (kept, with local touches)
- A small "Durant, OK · Local AI resources" line above the hero, plus a "Call or text 580-238-4777" line under the domain box.
- A "Local & reachable / No jargon / You own it" trio after the trust strip.
- A "More from Ʒʙɪ" strip linking to the 8 tools and to Services.
- A local proof block: "Built in Durant, serving Bryan County & Texoma", with a link to /durant.

## New pages
- **/solutions**: all 8 Ʒʙɪ tools (BookMe, Browser, LinkDen, Office, OS, PlanIt, SixVox, Voice). Each gets a card, who it's for, and an outbound link, plus a short "how they work together" section.
- **/services**: overview of the 6 services. Each one also gets its own page: /services/ai-setup, /websites, /custom-apps, /automation, /security, /social. Every service page has a plain-English intro, what's included, the 4-step "Free chat → Simple plan → We set it up → You're ready" process, an FAQ and an inquiry form.
- **/get-started**: the 3-question quiz ("What would help most right now?") that points to a tool or service, plus the AI project advisor. You describe your business in your own words and get suggested tools and services with a next step. It always notes that a real person will confirm.
- **/projects**: recent work, starting with Woody Ford (woodyford.me). Each project gets a card with an image, a short summary and a link.
- **/durant**: a local page covering Durant, Bryan County and Texoma. It says who we help and how to meet in person, call or text, and includes a local FAQ ("Do I have to be in Durant?").

## Navigation and footer
- The header gets a "Ʒʙɪ" menu group: Solutions, Services, Projects, Durant, Get started. The Office product menu stays.
- The phone menu adds the same items.
- The footer gets new "Ʒʙɪ" and "Services" columns plus the "Built by a Google Certified Developer" link.

## Styling and copy
- Pages use the existing Electric Cyan look and fonts, along with the shared header and footer.
- The tone is casual and plain-English for small businesses, with no hype.
- Tool images are created fresh in the cyan style rather than linked from 3bi.io.

## Technical details
- Tool and service data go into a new `src/components/landing/parent.ts` that is separate from `products.ts`. Contacts still come from `src/lib/brand.ts`.
- Each new page gets its own route file and a unique `head()`. Each also gets `staticData.sitemap: true`. /durant adds LocalBusiness/ProfessionalService JSON-LD for Durant, OK.
- The quiz runs on the client and maps answers to tools and services. The advisor is a server function that calls the Lovable AI Gateway through `ai.server.ts`, with input-length limits and a per-IP rate limit like the inquiry form.
- Service-page forms reuse `InquiryForm`, so leads keep going to support@3bi.io and the owner inbox.
- Update tests: the sitemap URL count and brand values.
- Checks: Playwright at 390/820/1440 for overflow and one H1 per page, plus the quiz and advisor flow and a form submission. Then confirm the build is clean.

## Open items
- Real project details and images beyond Woody Ford are needed. Until then, placeholders will be clearly marked as such.
- The Google developer profile link on 3bi.io reads "g.dev/cofyforbes", which may be a typo. It needs confirming.
