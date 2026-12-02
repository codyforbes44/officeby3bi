# Restore Companimates email

**hello@companimates.com already exists in 3BI Mail.** Resend has sending and receiving enabled, but all five required email records are absent from public DNS. The existing incoming-mail connection is enabled and its address rejects unsigned requests correctly; actual delivery still needs testing after DNS is repaired.

There is no connected GoDaddy tool here to add these records for you. Open **GoDaddy → companimates.com → DNS → Add record** and add the following. Leave website A/AAAA records, nameservers, and the existing DMARC record unchanged.

| Type | Name / Host | Value | Priority |
| --- | --- | --- | --- |
| TXT | `resend._domainkey` | Copy the complete DKIM value below | — |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
| CNAME | `rsend` | `send.forge.rmta.net` | — |
| MX | `@` | `receive.forge.rmta.net` | 10 |

Use GoDaddy’s default TTL. Enter only the shown host label; GoDaddy adds `.companimates.com` automatically. The root MX belongs at `@`, not `hello`.

## Complete DKIM TXT value

This is a **public DNS authentication value**, not an API key. Copy it as one line without adding quotes:

```text
p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDEf3Pwwoi/zQ5T/VNcYyVGTG/swDcFJyws+L7lUvTDOUg6zUwbb+3eAX4IjQj/HfotKakWT6f5fwdv2KVfilmX9eNk5ZUNtfeP33Y8yRDakOGZOKepNR2GqA5mrtkzrL5mJ5d5D1GV1fI9RIx5xaHb/zGYfrvlyar6hMIxi+TNAQIDAQAB
```

If GoDaddy shows an existing record at one of these exact names, compare it before adding a duplicate. Do not delete unrelated records. The required root MX directs incoming domain mail to Resend; if another mail service is currently in use, flag that before replacing its records.

After you add the records, I can recheck them, verify the domain, and refresh 3BI Mail’s status. Then we can test sending to an address you approve and receiving a reply. No website changes or publishing are needed for these DNS additions.