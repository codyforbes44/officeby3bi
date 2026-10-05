# Mail page refresh (phone-first)

Bring /products/mail up to the same level as the Maps page, and tidy every Mail mention across the public pages.

## Mail product page
- **Hero**: sharper headline and lead; domain field stays as the main action, plus a note "Live now at inbox.3bi.io — works with the domain you already own."
- **See it in action**: new showcase image (dark charcoal/lime) showing phone + desktop inbox, an alias label on a message, AI summary card with suggested reply, spam folder and unread badge. Labels: Your own domain, Aliases, AI summary, Spam control, Attachments, Install.
- **What you get**: 9 feature cards (swipe row on phones): Addresses & aliases, Alias tracking per contact, Summarize & reply, Smart spam + one-click unsubscribe, Attachments & Drive, Live alerts & badges, Gmail inside 3ʙɪ (Google sign-in), Signed, trusted delivery, Install on any device.
- **How it works**: 3 steps — Add your domain, Copy the DNS records (we check them for you), Send and receive.
- **Mail FAQ** (new, collapsible): keep my current email provider?, does AI read my mail?, can I use several domains?, phone app?, what about spam?
- New Mail share image (1200x630) matching the showcase.

## Elsewhere
- Homepage Mail card, product menu points, footer and integrations Mail lines reviewed for consistent wording (aliases, AI only when asked, own domain).
- Homepage Mail preview mock gets an alias tag and AI summary row.

## Check
Phone (390), tablet (820), desktop (1440): nothing scrolls sideways, swipe row works, FAQ opens with a tap, images load.

## Technical details
- `ProductPage.tsx`: add optional `faq` prop (native details/summary, no JS) reused by later product pages.
- `products.mail.tsx`: showcase (`src/assets/mail-showcase.jpg`), steps, faq, features, note; `productHead` keeps `og-mail.jpg?v=` bump.
- `ProductMock` MailMock and `products.ts` points edited for copy only.
