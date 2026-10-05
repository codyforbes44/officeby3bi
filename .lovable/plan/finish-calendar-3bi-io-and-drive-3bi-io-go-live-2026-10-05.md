# Finish calendar.3bi.io and drive.3bi.io go-live

## Current state (verified)
- GoDaddy DNS for both subdomains matches Lovable's records exactly (TXT proof + A record 185.158.133.1) on nameservers ns27/ns28.domaincontrol.com.
- **calendar.3bi.io**: status `active`, verified, serving.
- **drive.3bi.io**: status `active_provisioning` — DNS verified, hosting setup finishing on its own (started ~1 minute ago). Next step: wait.
- **Problem**: `https://calendar.3bi.io/` currently answers with a 302 redirect to `https://3bi.io/` because 3bi.io is set as the project's **Primary domain**. Lovable sends all other connected domains (and traffic) to the primary over HTTPS — so today, a visitor to calendar.3bi.io lands on the marketing site at 3bi.io, never on the Calendar app. drive.3bi.io will do the same once it finishes provisioning.

## Plan
No code changes are needed — the app already routes `calendar.*` hosts to `/calendar` and `drive.*` hosts to `/drive` once traffic reaches it. The remaining work is configuration and verification:

1. **Unset 3bi.io as primary domain** (user action, cannot be done from here):
   - Project Settings → Project section → Domains.
   - Open the three-dot menu (⋯) on **3bi.io** → **Unset as primary**.
   - After this, 3bi.io, calendar.3bi.io, and drive.3bi.io each serve the app at their own address with no redirects.
2. **Wait for drive.3bi.io provisioning** to flip from `active_provisioning` to `active` (automatic; typically minutes).
3. **Verify both subdomains end to end** (I do this after step 1–2):
   - `https://calendar.3bi.io/` loads the Calendar app (host check sends `/` to `/calendar`).
   - `https://drive.3bi.io/` loads the Drive app (host check sends `/` to `/drive`).
   - `https://3bi.io/` still loads the marketing site normally.
   - Confirm no unexpected redirect remains on either subdomain.

## Notes
- TLS/SSL is provisioned automatically by Lovable; certificate validation records are provider-issued and not expected in DNS.
- If anything still redirects after unsetting the primary, re-check DNS records at GoDaddy for stray records conflicting with the A record.
