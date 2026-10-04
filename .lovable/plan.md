# Developer MCP server, Meta Muse integration, and Integrations menu

## What you'll get

1. **MCP server for outside developers.** Any MCP-compatible tool (Claude, Cursor, ChatGPT and others) can connect to a 3ʙɪ Mail account and:
   - **Read mail:** list and search emails by folder or address, and open one, including its attachment list.
   - **Send mail:** send a new email, reply, or forward from the user's own-domain addresses and aliases, following the same rules as the app (the domain must be verified, and the alias must belong to that address).
   - **Organize:** archive, move to Trash, restore to Inbox, mark as read or unread, report spam or mark as not spam.
2. **Personal access keys.** A new **Developer access** page under Settings lets you create named keys and choose what each one can do (read, send, organize). Each key is shown once when created. The page shows when a key was last used, and you can revoke a key at any time.
3. **Meta Muse integration.** Muse becomes a second AI engine for the existing AI helpers: Summarize, Smart reply, Summarize & suggest reply, and Draft from a prompt. A setting lets you pick **3ʙɪ AI (default)** or **Meta Muse**, and the helpers show which engine wrote each answer. If Muse is unavailable, you see a clear message instead of a silent switch.
4. **Integrations on the homepage.** A new **Integrations** item in the top menu and the footer opens a public page with two sections:
   - **MCP for developers:** what it does, how to create a key, the server address, and copy-paste setup snippets for common tools.
   - **Meta Muse:** what Muse does inside 3ʙɪ Mail and how to turn it on.

## Needed from you

- **Your Meta Muse API key.** After you approve this plan, a secure form will open for it. The key stays on the server and is never shown in the app.

## Technical details

- **Keys table (`api_keys`):** owner_id, name, key prefix, SHA-256 hash of the key, scopes (`read`/`send`/`organize`), last_used_at, revoked_at, created_at. Owners can manage only their own keys (RLS plus grants). The raw key is generated on the server, returned once, and never stored.
- **MCP endpoint:** a public server route at `/api/public/mcp` using the MCP Streamable HTTP protocol (JSON-RPC: `initialize`, `tools/list`, `tools/call`). It takes `Authorization: Bearer 3bi_...`, hashes the key and looks it up with the service client, rejects revoked keys and missing scopes, and scopes every query to that key's owner_id. The send logic moves from `sendEmail` into a shared `*.server.ts` helper that both the app and MCP use. Email bodies go back as plain text, with HTML stripped. Tool inputs are checked with Zod, and errors come back as MCP tool errors.
- **Key management:** `createApiKey`, `listApiKeys` and `revokeApiKey` are `requireSupabaseAuth` server functions. A new `/_authenticated/settings/developer` page is linked from the app menu.
- **Muse:** stored as `MUSE_API_KEY`. Calls go server-side to `https://api.meta.ai/v1/responses` with model `muse-spark-1.3-contributor`. The AI helper picks the engine from a new `profiles.ai_provider` column (`lovable` | `muse`, default `lovable`). Errors pass through with their status, with no automatic fallback. I'll check the response format with one live call before wiring it up.
- **Marketing:** a new public SSR route `/integrations`, with its own head() title and description and anchors `#mcp` and `#muse`. The nav item is added in `index.tsx` and `SiteFooter.tsx`, and it collapses into the phone menu.
- **AGENTS.md:** record the MCP auth model and the AI-engine choice.
