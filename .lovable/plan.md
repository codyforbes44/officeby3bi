# Leah’s one-time Mail by 3ʙɪ welcome

## Goal
Send one welcome email to **leah@taggrescue.org** after taggrescue.org and Leah’s mailbox are ready. This is a one-time message, not an automatic notification feature.

## Confirmed current state
The latest read shows taggrescue.org is added, with both its displayed and trusted status set to `not_started`. No mailbox with the address leah@taggrescue.org is linked to it yet. The project already uses a connected Resend service for mail. The official system sender is x@3bi.io and support contact is support@3bi.io.

## Steps
1. Recheck readiness before sending. Confirm the provider reports full sending and receiving configuration for taggrescue.org, and confirm Leah’s mailbox exists and belongs to that domain. Do not treat sending-only verification as completed setup.
2. If either condition is missing, hold the message and report what remains. Do not change DNS, create an account or mailbox, or send a premature welcome. No background monitoring will continue after the conversation ends; resume when Cody reports setup complete.
3. Verify that x@3bi.io can send through the existing connected Resend service. Use **Mail by 3ʙɪ <x@3bi.io>**, with support@3bi.io as the reply address. Do not send as Leah or switch email providers.
4. Send the approved text below once to leah@taggrescue.org. Use a stable event-specific idempotency key supported by the provider, and check the result before retrying an uncertain send. No attachments, passwords, private records, or promotional content.
5. Report whether the provider accepted the email. Do not equate acceptance with inbox delivery; check available delivery status separately if needed.

## Email draft
**To:** leah@taggrescue.org  
**Subject:** Welcome to Mail by 3ʙɪ — taggrescue.org is ready

Hi Leah,

Welcome to Mail by 3ʙɪ! Your taggrescue.org domain setup is complete, and your leah@taggrescue.org mailbox is ready to send and receive email.

Sign in to open your mailbox: https://3bi.io/auth

Use the sign-in method associated with your account. If you need help getting started, reply to this email or contact support@3bi.io.

Welcome aboard,
Mail by 3ʙɪ

## Technical details and verification
- Use the existing connected email service for this one-off send; no app notification endpoint, scheduled job, new email infrastructure, database schema change, or deployment is needed.
- Read domain and mailbox readiness without exposing account IDs or unrelated mail content. Verify the provider’s current domain records rather than relying solely on the editable display status.
- Confirm the exact recipient, sender, subject, links, and completion claim before dispatch. The message must not send while pending, partially configured, or without Leah’s mailbox.
- Preserve the send receipt for this task and avoid duplicates. Provider idempotency has a limited retention period, so never assume it provides permanent deduplication.

## Scope
No website, branding, feature, dependency, domain, DNS, or database changes. No publishing or deployment. Only the one-time email is sent after readiness is confirmed.
