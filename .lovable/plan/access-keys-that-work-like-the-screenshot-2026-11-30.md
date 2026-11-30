# Access keys that work like the screenshot

## What exists today

- Settings → Integrations already creates, lists and revokes access keys, shows each key's first characters and when it was last used, and offers a Full access option.
- The web API takes one address per action (`/api/public/v1/<action>`); the base address only answers a listing request.
- There is no ready-to-copy example on the key screen, no "who am I" action, no record of what each key did, and no per-key call limit.

## What changes

1. One address, action in the body
   - `POST https://3bi.io/api/public/v1` with `{"action":"list_files", ...}` runs that action, exactly as in the screenshot.
   - The existing per-action addresses keep working, so nothing already connected breaks.

2. Actions named like the screenshot, mapped to this account
   - `whoami` (key name, access level, account email)
   - `list_files`, `read_file`, `upload_file`, `delete_file` (Drive; delete goes to Trash unless asked to be permanent)
   - `list_activity` (what this account's keys have done)
   - All current Mail, Calendar and Drive actions stay available under their current names.
   - Drive and activity actions need a Full access key, as today; limited keys stay Mail-only.

3. Activity record
   - Every call is recorded as "api key: <name>" with the action, the time and whether it succeeded. Message contents, file contents and the key itself are never recorded.
   - A "Recent key activity" list appears under the keys in Settings → Integrations.
   - Records older than 90 days are removed automatically.

4. Call limit
   - Up to 120 calls a minute per key, across the web API and the assistant address. Over the limit, the call is refused with a clear "try again in N seconds" answer.

5. Key screen
   - A "How to use a key" box with the copyable example from the screenshot (using this app's address and the `3bi_` key format), the list of actions, and the activity and limit notes.
   - Each key shows Active or Revoked next to its first characters and last-used time.
   - The public Integrations guide gets the same example.

## Left out on purpose

The screenshot's `list_secrets`, `get_secret`, `list_remote_servers`, `call_remote_tool` and `call_external_api` belong to that other app. This account has no stored secret values or remote servers, and keys here never reach sign-in, security, admin tools or domains. Those five actions are not added.

## Technical details

- Migration: `api_key_events` (id, owner_id, key_id, key_name, action, ok, status, created_at) with RLS select for owner only, no client writes, grants per the public-schema rules; index on (key_id, created_at desc). Daily pg_cron purge at 90 days, following the existing `drive-purge` job pattern.
- Rate limit: count the key's `api_key_events` rows in the last 60 seconds inside `authenticate`/`runTool` path; return 429 with `Retry-After`. No in-memory counters (workers are stateless).
- `src/lib/keyapi.server.ts`: accept POST at the base route, read `action` from the JSON body, pass the rest as arguments; add POST handler to `src/routes/api/public/v1.index.ts`.
- `src/lib/keytools/`: add `whoami`, `list_activity`, and the four file aliases as thin wrappers over the existing Drive tools so `runTool` remains the single permission check and every query still filters by the key's owner_id.
- Logging happens once in `runTool`, so the assistant endpoint and web API share it.
- `settings.integrations.tsx`: "How to use a key" card, Active badge, activity list (RLS-scoped client read).
- Tests in `src/test/access-keys.test.ts`: body-action routing, alias scope gating, 120/min limit, activity row written without payload, owner-only activity read.
- Update the MCP/key rule in `src/lib/AGENTS.md`.

## Optional ideas

- Per-key activity filter in the list.
- A different call limit per key.
