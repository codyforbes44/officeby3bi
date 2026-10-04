# 3ʙɪ Mail homepage + guided onboarding

Right now, visiting the site's main address jumps straight to the inbox (or sign-in). Replace that with a real public homepage that explains the product and walks new visitors into setup.

## Homepage (public, `/`)

Keeps the existing look: dark theme, lime accent, Sora/Manrope, the envelope logo. Mobile-first.

1. **Top bar**: logo, "Sign in" link, and a "Get started" button. Signed-in visitors see "Open inbox" instead. No automatic redirect, so the page never flashes.
2. **Hero**: the headline "Email on your own domain." with one line of support text. The main action is a **domain field** ("yourbusiness.com" → Start). It carries the domain into sign-up and setup, so visitors start onboarding right from the first screen. Next to it, a styled mock of the inbox showing addresses on two domains, an AI summary card and an alias tag.
3. **How it works** in 3 steps: Sign up (Google or email) → Add your domain and copy the DNS records → Create addresses and send and receive.
4. **Features grid**: multiple domains and addresses in one inbox, aliases, AI summarize and suggest reply, attachments, live new-mail alerts, Gmail side-by-side (read and delete), and installable on phone and desktop.
5. **"Keep your current email" note**: explains in plain language that you can use a subdomain (inbox.yourdomain.com) so existing Outlook or Google mail keeps working. This is the main worry new users have.
6. **FAQ**: do I need to move my domain, how long DNS takes, is my mail private, what happens to existing email.
7. **Final call to action** (domain field again) and a footer.

## Onboarding flow

```text
Homepage domain field ─► /auth?domain=x  (sign-up mode preselected, "Setting up x" shown)
        └─ after sign-in ─► /welcome?domain=x (domain prefilled, one tap to add)
              └─ DNS records shown with copy buttons + "Check records"
                    └─ create first address ─► inbox
```

- Sign-in page accepts an optional `domain` and stays on sign-up mode for new visitors.
- The welcome step reads the domain. Since Google sign-in redirects through the browser, the domain is also kept in browser storage. The field is prefilled, and a progress indicator (1 Domain · 2 DNS · 3 Address) makes the steps clear.
- Existing users who sign in from the homepage go straight to their inbox, as today.

## Technical details

- `src/routes/index.tsx`: remove the `beforeLoad` redirect and render the landing page with SSR. Keep the existing head metadata (title, description, OG). Detect the session client-side after hydration only to swap the top-bar button.
- New `src/components/landing/*` for sections. Uses semantic tokens only, plus new gradient and shadow tokens in `src/styles.css`.
- `auth.tsx`: `validateSearch` with optional `domain`. After sign-in, navigate to `/welcome` when a pending domain exists, otherwise to the inbox. Google `redirect_uri` stays `window.location.origin`, and the pending domain is read from storage afterward.
- `welcome.tsx`: prefill from the search value or storage, add the step indicator, and clear storage once the domain is added.
- The installed-app manifest `start_url` must point at `/mail/inbox`, so installed apps skip the homepage. I'll check it and fix it if needed.
- Verify with Playwright at phone and desktop sizes, signed out (homepage → domain → sign-up page shows the domain) and signed in (the Open inbox button appears).
