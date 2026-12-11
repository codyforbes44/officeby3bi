# MCP address for outside tools to connect to 3BI

## What already works today

Both addresses answered on 3bi.io when checked just now:

| Address | How the outside tool signs in | What it can do |
| --- | --- | --- |
| `https://3bi.io/mcp` | The person signs in to 3BI and approves the connection (no key to paste) | Read the owner's Mail folders, addresses, messages, Calendar events and Drive file names; mark mail read or unread |
| `https://3bi.io/api/public/mcp` | An access key from Settings → Integrations, sent as `Authorization: Bearer <key>` | Mail for a limited key; Mail, Calendar and Drive including delete for a Full access key |

So an outside tool can be given either address now. The first is the one to paste into assistants that offer "Add custom connector / MCP URL" (Claude, ChatGPT and similar). The second suits tools that only accept a URL plus a key.

## What is missing

Settings → Integrations and the public Integrations guide show only the key address. The sign-in address `https://3bi.io/mcp` is not shown anywhere in the app, so there is no place to copy it from.

## Changes

1. Settings → Integrations: add a "Connect an AI assistant" row at the top of the addresses list with `https://3bi.io/mcp`, a copy button and one line saying the assistant will ask you to sign in and approve. Keep the existing key address below it, relabelled "AI tools with a key (MCP)".
2. Public Integrations guide (`/integrations#mcp`): show both addresses with a short "which one do I use" note and the three steps for each (paste the address, sign in and approve; or paste the address and the key).
3. Check after the change: open Settings signed in and confirm both addresses show and copy; confirm both addresses still answer on 3bi.io; run the existing tests.

Nothing changes in what either address is allowed to do.

## Technical details

- Move the two addresses into one shared constant file (for example `src/lib/mcp-urls.ts`) used by `settings.integrations.tsx` and `integrations.tsx`, replacing `MCP_URL` and `URL_`.
- No changes to `src/lib/mcp/`, `src/lib/mcp.server.ts`, routes, database or the consent page; no manifest change, so no extraction needed.
- Publish afterwards so the updated Settings and guide pages appear on 3bi.io.

## Optional ideas

- Add the write tools (send mail, create events) to the sign-in address so it matches what a Full access key can do.
- The earlier, separate request (connecting 3BI to someone else's MCP server by URL) is not part of this plan; it still needs the first server's address.
