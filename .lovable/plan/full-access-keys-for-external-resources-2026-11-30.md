# Full access keys for external resources

## Goal
Let a signed-in user create one key that gives an outside tool the same reach they have over their own Mail, Calendar and Drive, including delete. The same key works two ways: for AI assistants (the existing connection address) and for other apps or scripts (a new plain web API).

## What exists today (confirmed)
- Access keys are created on the Integrations settings page, shown once, and stored only as a fingerprint.
- A key carries any of three permissions: read, send, organize. All three cover Mail only.
- Keys work only at the assistant address `/api/public/mcp`. There is no plain web API.
- The key-based connection has no Calendar tools, no Drive tools and no delete tools.
- The permission list on a key is free text in the database, so a new permission needs no database change.

## What the user will see
1. **Integrations page, "Access keys"**
   - A new choice when creating a key: "Limited" (today's three tick boxes) or "Full access".
   - Full access shows a plain warning listing what the key can do, and requires typing the key name to confirm before it is created.
   - Full access keys carry a clear "Full access" label in the key list. Copy-once and Revoke behave as today.
   - Two addresses to copy: the assistant address and the new web API address, with a short example for each.
2. **Public Integrations page**: a short section describing the web API and full access keys.

## What a full access key can do
Everything is limited to the key owner's own data.

| Area | Actions |
|---|---|
| Mail | Everything limited keys do today, plus: move to Trash, delete forever, empty Trash, rename and delete folders |
| Calendar | List calendars and events, create, change and delete events |
| Drive | List and search files, get a short-lived download link, create folders, upload (short-lived upload link), rename, move, move to Trash, restore, delete forever |

Deletes go to Trash unless the caller explicitly asks for a permanent delete.

## What a full access key cannot do
- Create, view or revoke access keys
- Change sign-in details, password or profile security
- Use admin features
- Add or remove mail domains
- Reach another person's data, including files others shared with the owner
- Meets and Maps (not part of this request)

Limited keys keep working exactly as they do now and never see the new delete, Calendar or Drive actions.

## Build steps
1. Read the Calendar and Drive save, move and delete paths in the app so the key actions follow the same rules (Drive: record before upload, stored file removed before its record; Calendar: recurring events).
2. Add the `full` permission: a full key passes every permission check; a limited key is refused the new actions.
3. Add the new Mail, Calendar and Drive actions to the shared action list used by the key-based connection.
4. Add the web API on top of that same action list, so both doors enforce identical rules:
   - `GET /api/public/v1` lists the actions the key may use, with their inputs
   - `POST /api/public/v1/{action}` runs one action with a JSON body
   - Same `Authorization: Bearer` key, clear 401 / 403 / 400 answers
5. Update the Integrations settings page (key type, warning, confirmation, label, addresses, examples).
6. Update the public Integrations page copy.
7. Tests for the rules: full key allowed everywhere; limited key refused delete, Calendar and Drive; revoked key refused; every action is owner-only; permanent delete needs the explicit flag.
8. Check in the running app: create a full key, call the web API and the assistant address with it, confirm a limited key is refused, revoke and confirm refusal.
9. Record the rule in `src/lib/AGENTS.md`. Publishing is needed before outside tools can use it.

## Technical details
- `src/lib/apikeys.functions.ts`: accept `full` in scopes; when present store `['full']` only.
- `src/lib/mcp.server.ts`: `Scope` gains `full`; one `allows(ctx, scope)` helper used by `tools/list`, `tools/call` and the REST route. New tools get scope `full`. Split tools into `src/lib/keytools/{mail,calendar,drive}.ts` to keep files small.
- The key endpoint runs with the service client, so every new query filters by `owner_id = ctx.ownerId`; Drive actions touch only rows where the key owner is the owner, not `drive_shares` access.
- Drive bytes never pass through the server: download and upload use short-lived signed URLs on the private `drive` bucket at `{owner_id}/{item_id}`.
- New route `src/routes/api/public/v1.$.ts` (or `v1.index.ts` + `v1.$action.ts`) with `staticData.sitemap: false`, CORS matching the MCP route, and the same `authenticate`.
- The OAuth-based server in `src/lib/mcp/` is unchanged.
- No database migration.

## Optional ideas
- Expiry date on keys (needs one new column)
- Per-key activity log of actions taken
- Creating Drive share links through a full key
