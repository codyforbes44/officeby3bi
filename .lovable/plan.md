# Restore hello@companimates.com in 3BI Mail

## Scope
Make the existing **hello@companimates.com** mailbox send and receive through 3BI Mail and the connected Resend service. Leave website hosting, other domains, suite apps, and page content unchanged.

The mailbox exists in 3BI Mail; its domain currently has a **pending** email status. Preserve the existing mailbox and its messages rather than recreating it.

## Repair steps
1. Recheck live DNS and Resend’s current required records. Confirm the sending and receiving configuration and identify any missing or conflicting records.
2. Supply the exact required DNS changes for companimates.com. Use automatic setup if an available authorized tool supports it; otherwise provide the records for you to add at the DNS provider. Do not replace website records or weaken email authentication.
3. Once the records are visible, verify the domain with Resend and refresh its status in 3BI Mail. Confirm hello@companimates.com remains linked to the correct account.
4. Check that incoming Resend email notifications reach 3BI Mail and route to this mailbox. Repair only a confirmed connection issue, preserving signature checks and account isolation.
5. Verify the complete flow: send a clearly labeled test from hello@companimates.com to an address you approve, receive a reply, and confirm both messages appear in the signed-in mailbox. Report any remaining blocker rather than claiming delivery from a send request alone.

## Technical details
- Use the existing Resend connection and domain record, not a second domain or replacement mailbox.
- Match DNS values to Resend’s live domain response, including DKIM, sending records, and the receiving MX record.
- Use existing authenticated domain verification and the signed inbound webhook. No new public secret-bearing endpoints.
- If code changes are necessary, add targeted regression tests for the confirmed issue; no unrelated refactor or publishing without approval.

## Dependencies
DNS changes may require your access to the domain’s DNS provider. Sending and receiving tests require an approved recipient and a reply. Website redirects are outside this repair.
