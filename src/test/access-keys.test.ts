import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/send.server", () => ({ sendAsOwner: vi.fn() }));
import { CALLS_PER_MINUTE, handleRpc, runTool, TOOLS, visibleTools } from "@/lib/mcp.server";
import { handleRest } from "@/lib/keyapi.server";
import { allows, type KeyCtx } from "@/lib/keytools/types";

const owner = "11111111-1111-4111-8111-111111111111";
const id = "22222222-2222-4222-8222-222222222222";
const limited: KeyCtx = { ownerId: owner, scopes: ["read", "send", "organize"] };
const full: KeyCtx = { ownerId: owner, scopes: ["full"] };
const FULL_ONLY = ["delete_emails", "empty_trash", "delete_folder", "list_events", "create_event", "delete_event", "list_files", "upload_file", "delete_files"];

type Call = { table: string; ops: [string, unknown[]][] };
/** Records every query; single-row reads resolve to `rows[table]` (default none), lists to an array. */
function fakeDb(rows: Record<string, unknown> = {}) {
  const calls: Call[] = [];
  const removed: string[][] = [];
  const from = (table: string) => {
    const entry: Call = { table, ops: [] };
    calls.push(entry);
    const chain: any = new Proxy({}, {
      get: (_t, prop: string) => {
        if (prop === "then") {
          const single = entry.ops.some(([op]) => op === "maybeSingle" || op === "single");
          return (resolve: (v: unknown) => void) => resolve({ data: rows[table] ?? (single ? null : []), error: null });
        }
        return (...args: unknown[]) => { entry.ops.push([prop, args]); return chain; };
      },
    });
    return chain;
  };
  const storage = { from: () => ({ remove: async (p: string[]) => { removed.push(p); return { error: null }; } }) };
  return { from, storage, rpc: async () => ({ data: [], error: null }), calls, removed };
}
const did = (c: Call, op: string) => c.ops.some(([o]) => o === op);

describe("Access key permissions", () => {
  it("lets a full key pass every permission check", () => {
    for (const need of ["read", "send", "organize", "full"] as const) expect(allows(["full"], need)).toBe(true);
  });
  it("never lets a limited key reach full-only actions", () => {
    expect(allows(["read", "send", "organize"], "full")).toBe(false);
    expect(allows(["read"], "organize")).toBe(false);
  });
  it("hides delete, Calendar and Drive actions from limited keys", () => {
    const names = visibleTools(limited).map((t) => t.name);
    for (const n of FULL_ONLY) expect(names).not.toContain(n);
    expect(names).toEqual(expect.arrayContaining(["list_emails", "send_email", "move_emails"]));
  });
  it("shows every action to a full key", () => expect(visibleTools(full)).toHaveLength(TOOLS.length));
  it("refuses full-only actions for a limited key without touching data", async () => {
    for (const name of FULL_ONLY) {
      const db = fakeDb();
      const out = await runTool(db, limited, name, { ids: [id], permanent: true });
      expect(out).toMatchObject({ ok: false, reason: "forbidden" });
      expect(db.calls).toHaveLength(0);
    }
  });
  it("refuses them through the assistant endpoint too", async () => {
    const db = fakeDb();
    const res = await handleRpc(db, limited, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "delete_files", arguments: { ids: [id], permanent: true } } });
    expect(JSON.stringify(res)).toContain('"isError":true');
    expect(db.calls).toHaveLength(0);
  });
});

describe("Full access deletes", () => {
  it("moves mail to Trash unless permanent is asked for", async () => {
    const db = fakeDb();
    const out = await runTool(db, full, "delete_emails", { ids: [id] });
    expect(out.ok).toBe(true);
    expect(db.calls.some((c) => did(c, "delete"))).toBe(false);
    expect(db.calls[0]?.ops[0]).toEqual(["update", [{ folder: "trash", custom_folder_id: null }]]);
  });
  it("deletes mail forever only with permanent=true", async () => {
    const db = fakeDb({ emails: [{ id }], email_attachments: [{ storage_path: `${owner}/a.pdf` }, { storage_path: "someone-else/b.pdf" }] });
    const out = await runTool(db, full, "delete_emails", { ids: [id], permanent: true });
    expect(out).toMatchObject({ ok: true, result: { deleted: 1 } });
    expect(db.calls.some((c) => c.table === "emails" && did(c, "delete"))).toBe(true);
    expect(db.removed).toEqual([[`${owner}/a.pdf`]]);
  });
  it("moves Drive files to Trash unless permanent is asked for", async () => {
    const db = fakeDb();
    await runTool(db, full, "delete_files", { ids: [id] });
    expect(db.calls.some((c) => did(c, "delete"))).toBe(false);
    expect(db.calls[0]?.ops[0]?.[0]).toBe("update");
  });
});

describe("Full access stays inside the owner's data", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["delete_emails", { ids: [id] }], ["delete_emails", { ids: [id], permanent: true }], ["empty_trash", {}],
    ["rename_folder", { id, name: "Bills" }], ["delete_folder", { id }],
    ["list_calendars", {}], ["list_events", { from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" }],
    ["create_event", { title: "Call", start_at: "2026-01-01T10:00:00Z", end_at: "2026-01-01T11:00:00Z" }],
    ["update_event", { id, title: "Call" }], ["delete_event", { id }],
    ["list_files", {}], ["get_file_link", { id }], ["update_file", { id, name: "x" }], ["restore_files", { ids: [id] }],
    ["delete_files", { ids: [id] }], ["delete_files", { ids: [id], permanent: true }], ["upload_file", { name: "a.txt", size: 3, parent_id: id }],
  ];
  it.each(cases)("%s filters by the key owner", async (name, args) => {
    const db = fakeDb();
    await runTool(db, full, name, args);
    expect(db.calls.length).toBeGreaterThan(0);
    for (const c of db.calls) {
      const scoped = c.ops.some(([op, a]) => op === "eq" && a[0] === "owner_id" && a[1] === owner);
      const inserted = c.ops.some(([op, a]) => op === "insert" && (a[0] as { owner_id?: string }).owner_id === owner);
      expect(scoped || inserted, `${name} → ${c.table}`).toBe(true);
    }
  });
  it("puts new Drive items and events under the key owner", async () => {
    const db = fakeDb({ calendars: { id }, calendar_events: { id }, drive_items: { id } });
    await runTool(db, full, "create_event", { title: "Call", start_at: "2026-01-01T10:00:00Z", end_at: "2026-01-01T11:00:00Z" });
    await runTool(db, full, "create_drive_folder", { name: "Docs" });
    const inserts = db.calls.flatMap((c) => c.ops.filter(([op]) => op === "insert").map(([, a]) => a[0] as { owner_id: string }));
    expect(inserts).toHaveLength(2);
    for (const row of inserts) expect(row.owner_id).toBe(owner);
  });
  it("rejects an event that ends before it starts", async () => {
    const out = await runTool(fakeDb(), full, "create_event", { title: "x", start_at: "2026-01-02T10:00:00Z", end_at: "2026-01-01T10:00:00Z" });
    expect(out).toMatchObject({ ok: false, reason: "failed" });
  });
});

describe("Web API", () => {
  const req = (path: string, init: RequestInit = {}, key = "3bi_abcdefghijklmnopqrstuvwxyz012345") =>
    new Request(`https://3bi.io/api/public/v1${path}`, { ...init, headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), "Content-Type": "application/json" } });
  const keyRow = (scopes: string[], revoked = false) => ({ api_keys: { id, owner_id: owner, scopes, revoked_at: revoked ? "2026-01-01T00:00:00Z" : null } });

  it("refuses a request with no key", async () => expect((await handleRest(fakeDb(), req("", {}, ""), null)).status).toBe(401));
  it("refuses an unknown key", async () => expect((await handleRest(fakeDb(), req(""), null)).status).toBe(401));
  it("refuses a revoked key", async () => expect((await handleRest(fakeDb(keyRow(["full"], true)), req(""), null)).status).toBe(401));
  it("lists only the actions the key may use", async () => {
    const lim = await (await handleRest(fakeDb(keyRow(["read"])), req(""), null)).json();
    expect(lim.full_access).toBe(false);
    expect(lim.actions.map((a: { name: string }) => a.name)).not.toContain("delete_emails");
    const all = await (await handleRest(fakeDb(keyRow(["full"])), req(""), null)).json();
    expect(all.actions).toHaveLength(TOOLS.length);
  });
  it("answers 403 when a limited key asks for a full-only action", async () => {
    const res = await handleRest(fakeDb(keyRow(["read", "send", "organize"])), req("/delete_emails", { method: "POST", body: JSON.stringify({ ids: [id] }) }), "delete_emails");
    expect(res.status).toBe(403);
  });
  it("answers 404 for an unknown action and 400 for bad input", async () => {
    expect((await handleRest(fakeDb(keyRow(["full"])), req("/nope", { method: "POST", body: "{}" }), "nope")).status).toBe(404);
    expect((await handleRest(fakeDb(keyRow(["full"])), req("/delete_emails", { method: "POST", body: '{"ids":["x"]}' }), "delete_emails")).status).toBe(400);
    expect((await handleRest(fakeDb(keyRow(["full"])), req("/delete_emails", { method: "POST", body: "{oops" }), "delete_emails")).status).toBe(400);
  });
  it("runs the action named in the body at the base address", async () => {
    const res = await handleRest(fakeDb(keyRow(["full"])), req("", { method: "POST", body: '{"action":"list_calendars"}' }), null);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ calendars: [] });
  });
  it("answers 400 when the body names no action", async () => {
    expect((await handleRest(fakeDb(keyRow(["full"])), req("", { method: "POST", body: "{}" }), null)).status).toBe(400);
  });
  it("keeps the file actions full-only when named in the body", async () => {
    for (const action of ["list_files", "read_file", "upload_file", "delete_file", "list_activity"]) {
      const res = await handleRest(fakeDb(keyRow(["read", "send", "organize"])), req("", { method: "POST", body: JSON.stringify({ action, id }) }), null);
      expect(res.status, action).toBe(403);
    }
  });
  it("lets any valid key ask who it is", async () => {
    const res = await handleRest(fakeDb({ ...keyRow(["send"]), profiles: { email: "me@example.com" } }), req("", { method: "POST", body: '{"action":"whoami"}' }), null);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ access: "limited", account: "me@example.com" });
  });
  it("runs an allowed action", async () => {
    const res = await handleRest(fakeDb(keyRow(["full"])), req("/list_calendars", { method: "POST" }), "list_calendars");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ calendars: [] });
  });
});

describe("Key activity and call limit", () => {
  const keyed: KeyCtx = { ...full, keyId: id, keyName: "Ani" };
  const events = (db: ReturnType<typeof fakeDb>) => db.calls.filter((c) => c.table === "api_key_events");

  it("allows up to 120 calls a minute per key", () => expect(CALLS_PER_MINUTE).toBe(120));
  it("records each call with the key name, action and outcome, and nothing from the request", async () => {
    const db = fakeDb();
    await runTool(db, keyed, "delete_file", { id });
    const row = events(db).flatMap((c) => c.ops.filter(([op]) => op === "insert").map(([, a]) => a[0]))[0];
    expect(row).toEqual({ owner_id: owner, key_id: id, key_name: "Ani", action: "delete_file", ok: true, status: "ok" });
  });
  it("records refused calls too", async () => {
    const db = fakeDb();
    await runTool(db, { ...limited, keyId: id, keyName: "Ani" }, "list_files", {});
    const row = events(db).flatMap((c) => c.ops.filter(([op]) => op === "insert").map(([, a]) => a[0]))[0];
    expect(row).toMatchObject({ action: "list_files", ok: false, status: "forbidden" });
  });
  it("refuses the 121st call inside a minute without running it", async () => {
    const db = fakeDb({ api_key_events: [{ created_at: new Date(Date.now() - 20_000).toISOString() }] });
    const out = await runTool(db, keyed, "delete_file", { id, permanent: true });
    expect(out).toMatchObject({ ok: false, reason: "limited", retryAfter: 40 });
    expect(db.calls.every((c) => c.table === "api_key_events" && !did(c, "insert"))).toBe(true);
  });
  it("answers 429 with a wait time over the web API", async () => {
    const db = fakeDb({ api_keys: { id, name: "Ani", owner_id: owner, scopes: ["full"], revoked_at: null }, api_key_events: [{ created_at: new Date(Date.now() - 20_000).toISOString() }] });
    const res = await handleRest(db, new Request("https://3bi.io/api/public/v1", { method: "POST", body: '{"action":"whoami"}', headers: { Authorization: "Bearer 3bi_abcdefghijklmnopqrstuvwxyz012345" } }), null);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("40");
  });
  it("lets the key call again once the 120th most recent call is a minute old", async () => {
    const db = fakeDb({ api_key_events: [{ created_at: new Date(Date.now() - 61_000).toISOString() }] });
    expect((await runTool(db, keyed, "list_files", {})).ok).toBe(true);
  });
  it("shows only the owner's key activity", async () => {
    const db = fakeDb();
    await runTool(db, full, "list_activity", {});
    expect(db.calls[0]?.ops.some(([op, a]) => op === "eq" && a[0] === "owner_id" && a[1] === owner)).toBe(true);
  });
  it("sends a single file to Trash unless permanent is asked for", async () => {
    const db = fakeDb();
    await runTool(db, full, "delete_file", { id });
    expect(db.calls.some((c) => did(c, "delete"))).toBe(false);
  });
});
