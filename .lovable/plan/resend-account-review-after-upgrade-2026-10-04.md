# Resend account review after upgrade

## What I found in your Resend account

| Item | State | Impact on 3ʙɪ Mail |
|---|---|---|
| inbox.bookme.bet | Verified, send + receive on | Ready to use |
| bookme.bet | Partially failed | Some records missing at your domain provider; sending may fail |
| jessicasnow.me | Failed | Records not found; can't send or receive yet |
| Webhooks | Only one, disabled, pointing at a different app (super-connector-app) | **Incoming mail will not reach 3ʙɪ Mail** — there is no webhook for this app |
| Contact lists | One ("General") | Not used by this app |

The upgrade itself mainly raises your limits (more domains, more sending). The most important problem is that the webhook you made earlier isn't in this account. Incoming mail can't arrive until that's fixed.

## Plan

1. **Fix incoming mail (highest priority)**
   - Add a "Connect incoming mail" button for you, the admin. It creates the webhook in Resend for the published app, using the "email received" event plus delivery events.
   - Resend gives back a new signing secret. You'll paste it into a secure form once, which replaces the old one.
   - Leave the other app's disabled webhook alone.

2. **Delivery status on sent mail**
   - Use the same webhook for delivered, bounced, failed and complaint events.
   - Sent messages show a small status: Delivered, Bounced or Failed.

3. **Clearer domain health on the Domains page**
   - Show "Partially failed" and "Failed" in plain words, and point to exactly which records are missing.
   - Add a "Re-check" option that asks Resend to check the domain again, not just reads the latest status.
   - bookme.bet and jessicasnow.me show up once they're added in the app (they're reused, as before).

4. **Use the higher limits**
   - Remove any per-user domain cap in the app, so users can add as many domains as your plan allows.
   - Show Resend's own error message (for example "plan limit reached") when adding a domain fails.

## Out of scope
- Contact lists and marketing broadcasts.
- Open and click tracking (off on all your domains; can be added later if you want it).

## Technical details
- New admin-only server function `ensureInboundWebhook` (uses `has_role(..., 'admin')` via `context.supabase`). It calls `POST /webhooks` with endpoint `https://mail-3bi.lovable.app/api/public/inbound` and events `email.received, email.delivered, email.bounced, email.failed, email.complained`. Its idempotent check is `GET /webhooks` matched on the endpoint. The `signing_secret` is shown once, then saved through `update_secret` for `RESEND_WEBHOOK_SECRET`.
- The user's account gets the `admin` role through a migration insert. Admin controls only render when the role check passes.
- Migration: add `delivery_status text` and `provider_email_id text` to `emails`. `sendEmail` stores the Resend email id, and the inbound route handles the extra event types by updating rows on `provider_email_id`.
- `verifyDomain` calls `POST /domains/{id}/verify` before `GET /domains/{id}`.
