/**
 * Regression tests for three access-control findings:
 *  - Maps search/directions spend a metered provider: visitor/global and per-user limits.
 *  - Meets guest seats: a name or a visible participant identity is never proof of a seat.
 *  - Drive public links: a link opens only an item its creator owns.
 * Server functions run through their real middleware chain (including the generated
 * session check); only the network, the token verifier and the database are faked.
 * The database-level protections are exercised live by src/test/db/security-guards.sql.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { runWithStartContext } from "@tanstack/start-storage-context";

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const SESSIONS: Record<string, string> = { "a.a.a": USER_A, "b.b.b": USER_B };

type Row = Record<string, unknown>;
const state = vi.hoisted(() => ({
  headers: {} as Record<string, string>,
  tables: {} as Record<string, Record<string, unknown>[]>,
  quotaCalls: [] as Record<string, unknown>[],
  quotaError: false,
  publicQuotaCalls: [] as Record<string, unknown>[],
  publicCounts: {} as Record<string, number>,
  publicQuotaError: false,
}));

// The build step normally hands each handler to the server runtime; without it, do the same here
// so the validator and middleware chain run for real in front of the handler.
vi.mock("@tanstack/react-start", async (original) => {
  const real = await original<Record<string, any>>();
  const wrap = (builder: any): any => new Proxy(builder, {
    get: (target, key) => {
      if (key === "handler") return (fn: unknown) => target.handler(fn, fn);
      const value = target[key];
      return typeof value === "function" ? (...args: unknown[]) => wrap(value(...args)) : value;
    },
  });
  return { ...real, createServerFn: (...args: unknown[]) => wrap(real["createServerFn"](...args)) };
});
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("http://localhost/_serverFn/x", { headers: state.headers }),
  getRequestHeader: (name: string) => state.headers[name.toLowerCase()],
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getClaims: async (token: string) =>
        SESSIONS[token] ? { data: { claims: { sub: SESSIONS[token] } }, error: null } : { data: null, error: new Error("invalid") },
    },
  }),
}));
vi.mock("@/integrations/supabase/client.server", () => {
  const from = (table: string) => {
    const filters: [string, unknown][] = [];
    let op: "select" | "insert" | "update" = "select";
    let patch: Record<string, unknown> = {};
    const run = () => {
      const rows = (state.tables[table] ??= []);
      if (op === "insert") { rows.push({ id: crypto.randomUUID(), role: "guest", user_id: null, ticket_hash: null, ...patch }); return []; }
      const hit = rows.filter((r) => filters.every(([k, v]) => r[k] === v));
      if (op === "update") hit.forEach((r) => Object.assign(r, patch));
      return hit;
    };
    const chain: any = {
      select: () => chain, limit: () => chain, order: () => chain, is: () => chain,
      eq: (k: string, v: unknown) => { filters.push([k, v]); return chain; },
      insert: (p: Record<string, unknown>) => { op = "insert"; patch = p; return chain; },
      update: (p: Record<string, unknown>) => { op = "update"; patch = p; return chain; },
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then: (resolve: (v: unknown) => void) => resolve({ data: run(), error: null }),
    };
    return chain;
  };
  // Mirrors public.consume_service_quota: one counter per user and service.
  const used = new Map<string, number>();
  const rpc = async (_fn: string, args: Record<string, unknown>) => {
    if (_fn === "consume_public_quota") {
      state.publicQuotaCalls.push(args);
      if (state.publicQuotaError) return { data: null, error: new Error("down") };
      const bucket = String(args["_bucket"]);
      const n = (state.publicCounts[bucket] ?? 0) + 1;
      state.publicCounts[bucket] = n;
      return { data: n <= Number(args["_limit"]), error: null };
    }
    state.quotaCalls.push(args);
    if (state.quotaError) return { data: null, error: { message: "down" } };
    const key = `${args["_user_id"]}:${args["_service"]}`;
    const n = (used.get(key) ?? 0) + 1;
    used.set(key, n);
    return { data: n <= Number(args["_per_minute"]) && n <= Number(args["_per_day"]), error: null };
  };
  const storage = { from: () => ({ createSignedUrl: async (p: string) => ({ data: { signedUrl: `signed:${p}` } }) }) };
  return { supabaseAdmin: { from, rpc, storage, resetQuota: () => used.clear() } };
});

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getRouteFn, searchPlacesFn } from "@/lib/maps.functions";
import { bookingPlaceFn } from "@/lib/booking.functions";
import { consumeMapsQuota, MAPS_LIMITS } from "@/lib/maps.server";
import { getJoinToken, joinStatus, requestJoin } from "@/lib/meet.functions";
import { ticketHash } from "@/lib/meet-join.server";
import { openPublicLink } from "@/lib/drive.functions";
import { sha256 } from "@/lib/drive.server";

/** Runs a server function the way the server does: validator, middleware, then handler. */
async function call<T = any>(fn: unknown, data: unknown, session?: string): Promise<{ result?: T; error?: Error }> {
  state.headers = session ? { authorization: `Bearer ${session}` } : {};
  const ctx = { contextAfterGlobalMiddlewares: {}, request: new Request("http://localhost/x"), startOptions: {}, getRouter: () => ({}) };
  try {
    return await runWithStartContext(ctx as never, () => (fn as any).__executeServer({ data }));
  } catch (error) {
    return { error: error as Error };
  }
}

const fetchMock = vi.fn(async (input: unknown) => {
  const url = String(input);
  if (url.includes("/directions/")) {
    return new Response(JSON.stringify({ code: "Ok", routes: [{ distance: 10, duration: 5, geometry: { coordinates: [] }, legs: [{ steps: [] }] }] }));
  }
  if (url.includes("/twirp/")) return new Response(JSON.stringify({ rooms: [] }));
  return new Response(JSON.stringify({ features: [{ geometry: { coordinates: [-96.37, 33.99] }, properties: { name: "Durant" } }] }));
});
const mapboxCalls = () => fetchMock.mock.calls.filter(([u]) => String(u).includes("connector-gateway")).length;

beforeEach(() => {
  process.env["SUPABASE_URL"] = "http://localhost:1";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
  process.env["LOVABLE_API_KEY"] = "test";
  process.env["MAPBOX_API_KEY"] = "test";
  process.env["LIVEKIT_URL"] = "wss://livekit.test";
  process.env["LIVEKIT_API_KEY"] = "test";
  process.env["LIVEKIT_API_SECRET"] = "test";
  state.tables = {};
  state.quotaCalls = [];
  state.quotaError = false;
  state.publicQuotaCalls = []; state.publicCounts = {}; state.publicQuotaError = false;
  (supabaseAdmin as any).resetQuota();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

describe("Maps public access is capped and signed-in limits remain per user", () => {
  const route = (n: number) => ({ mode: "car" as const, from: [-96.4 + n / 1000, 33.9] as [number, number], to: [-96.3, 34] as [number, number] });

  it("serves signed-out search and routes only after visitor and global counters", async () => {
    expect((await call(searchPlacesFn, { q: "signed out search" })).result).toHaveLength(1);
    expect((await call(getRouteFn, route(900))).result).toMatchObject({ distance: 10 });
    expect(state.quotaCalls).toHaveLength(0);
    expect(state.publicQuotaCalls.map((a) => a["_limit"])).toEqual([30, 100, 2000, 10, 30, 500]);
    expect(mapboxCalls()).toBe(2);
  });

  it("blocks visitor hourly and global ceilings before the provider", async () => {
    for (let i = 0; i < 10; i++) expect((await call(getRouteFn, route(5000 + i))).error).toBeUndefined();
    fetchMock.mockClear();
    expect(String((await call(getRouteFn, route(5011))).error)).toContain("Sign in to keep searching");
    expect(mapboxCalls()).toBe(0);
    state.publicCounts = { "mapsSearch:all:86400": 2000 };
    expect(String((await call(searchPlacesFn, { q: "global blocked" })).error)).toContain("Sign in to keep searching");
    expect(mapboxCalls()).toBe(0);
    const dailyBucket = String(state.publicQuotaCalls.find((a) => String(a["_bucket"]).startsWith("mapsSearch:") && a["_limit"] === 100)?.["_bucket"]);
    state.publicCounts = { [dailyBucket]: 100 };
    expect(String((await call(searchPlacesFn, { q: "daily blocked" })).error)).toContain("Sign in to keep searching");
    expect(mapboxCalls()).toBe(0);
  });

  it("fails closed for visitors if durable counters are unavailable", async () => {
    state.publicQuotaError = true;
    expect((await call(searchPlacesFn, { q: "counter unavailable" })).error).toBeDefined();
    expect(mapboxCalls()).toBe(0);
  });

  it("refuses a made-up session token", async () => {
    const out = await call(searchPlacesFn, { q: "forged token search" }, "x.y.z");
    expect(String(out.error)).toMatch(/Unauthorized/);
    expect(mapboxCalls()).toBe(0);
  });

  it("serves a signed-in user and counts the call against their own account", async () => {
    const out = await call(searchPlacesFn, { q: "durant main street" }, "a.a.a");
    expect(out.error).toBeUndefined();
    expect(out.result).toEqual([{ name: "Durant", detail: "", lng: -96.37, lat: 33.99 }]);
    expect(state.quotaCalls).toEqual([{ _user_id: USER_A, _service: "maps_search", _per_minute: MAPS_LIMITS.search.perMinute, _per_day: MAPS_LIMITS.search.perDay }]);
    expect(mapboxCalls()).toBe(1);
    const directions = await call(getRouteFn, route(1), "a.a.a");
    expect(directions.result).toMatchObject({ distance: 10, duration: 5 });
  });

  it("ignores identity or limits sent by the client", async () => {
    const out = await call(searchPlacesFn, { q: "client supplied identity", _user_id: USER_B, _per_minute: 1e9 }, "a.a.a");
    expect(out.error).toBeDefined();
    expect(state.quotaCalls).toHaveLength(0);
    expect(mapboxCalls()).toBe(0);
  });

  it("rejects oversized or out-of-range input", async () => {
    for (const bad of [{ q: "x".repeat(201) }, { q: "durant", lat: 91, lng: 0 }, { q: "durant", lat: 0, lng: 181 }, { q: 5 }]) {
      expect((await call(searchPlacesFn, bad, "a.a.a")).error).toBeDefined();
    }
    for (const bad of [{ ...route(2), mode: "plane" }, { ...route(2), from: [200, 0] }, { ...route(2), to: [0, Number.NaN] }]) {
      expect((await call(getRouteFn, bad, "a.a.a")).error).toBeDefined();
    }
    expect(mapboxCalls()).toBe(0);
  });

  it("stops one user at the limit without affecting another", async () => {
    const limit = MAPS_LIMITS.route.perMinute;
    for (let i = 0; i < limit; i++) expect((await call(getRouteFn, route(100 + i), "a.a.a")).error).toBeUndefined();
    const before = mapboxCalls();
    const over = await call(getRouteFn, route(500), "a.a.a");
    expect(String(over.error)).toMatch(/limit/i);
    expect(mapboxCalls()).toBe(before);
    expect((await call(getRouteFn, route(501), "b.b.b")).error).toBeUndefined();
  });

  it("fails closed when the counter can't be reached", async () => {
    state.quotaError = true;
    const out = await call(searchPlacesFn, { q: "counter is down" }, "a.a.a");
    expect(out.error).toBeDefined();
    expect(mapboxCalls()).toBe(0);
  });

  it("never counts a call without a verified user", async () => {
    const spy = vi.fn(async () => ({ data: true, error: null }));
    await expect(consumeMapsQuota(spy, "", "search")).rejects.toThrow(/Unauthorized/);
    await expect(consumeMapsQuota(spy, null, "route")).rejects.toThrow(/Unauthorized/);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("Meets guest seats belong to the browser that requested them", () => {
  const MEETING = "33333333-3333-4333-8333-333333333333";
  const CODE = "abc-defg-hij";
  const seats = () => state.tables["meeting_participants"] as Row[];
  const claims = (token: string) => JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());

  beforeEach(() => {
    state.tables = {
      meetings: [{ id: MEETING, code: CODE, title: "Planning", waiting_room: true, locked: false, owner_id: USER_A }],
      meeting_participants: [{ id: "host-row", meeting_id: MEETING, identity: USER_A, name: "Cody", role: "host", status: "admitted", user_id: USER_A, ticket_hash: null }],
    };
  });

  async function admittedGuest(name: string) {
    const { result } = await call(requestJoin, { code: CODE, name });
    seats().find((s) => s["identity"] === result.identity)!["status"] = "admitted";
    return { identity: result.identity as string, ticket: result.ticket as string };
  }

  it("gives a guest who asks to join their own seat and ticket, storing only the ticket's hash", async () => {
    const { result, error } = await call(requestJoin, { code: CODE, name: "Alice" });
    expect(error).toBeUndefined();
    expect(result).toMatchObject({ name: "Alice", status: "waiting", role: "guest" });
    expect(result.ticket).toMatch(/^[a-f0-9]{64}$/);
    const row = seats().find((s) => s["identity"] === result.identity)!;
    expect(row["ticket_hash"]).toBe(await ticketHash(result.ticket));
    expect(JSON.stringify(row)).not.toContain(result.ticket);
  });

  it("does not hand over an admitted guest's seat to someone using the same name", async () => {
    const alice = await admittedGuest("Alice");
    const { result } = await call(requestJoin, { code: CODE, name: "Alice" });
    expect(result.identity).not.toBe(alice.identity);
    expect(result.ticket).not.toBe(alice.ticket);
    expect(result.status).toBe("waiting");
    expect(seats().filter((s) => s["name"] === "Alice")).toHaveLength(2);
  });

  it("refuses a room token for another guest's identity without their ticket", async () => {
    const alice = await admittedGuest("Alice");
    const mallory = (await call(requestJoin, { code: CODE, name: "Mallory" })).result;
    const stolen = await call(getJoinToken, { code: CODE, identity: alice.identity, ticket: mallory.ticket });
    expect(stolen.result).toBeUndefined();
    expect(String(stolen.error)).toMatch(/Join request not found/);
    // Same answer as for a seat that doesn't exist, so the reply doesn't confirm the seat.
    const missing = await call(getJoinToken, { code: CODE, identity: crypto.randomUUID(), ticket: mallory.ticket });
    expect(String(missing.error)).toBe(String(stolen.error));
    expect((await call(getJoinToken, { code: CODE, identity: alice.identity })).error).toBeDefined();
  });

  it("does not let a visitor resume another guest's seat with a wrong ticket", async () => {
    const alice = await admittedGuest("Alice");
    const { result } = await call(requestJoin, { code: CODE, name: "Alice", identity: alice.identity, ticket: "0".repeat(64) });
    expect(result.identity).not.toBe(alice.identity);
    expect(result.status).toBe("waiting");
  });

  it("answers status checks the same for a wrong ticket and a missing seat", async () => {
    const alice = await admittedGuest("Alice");
    const wrong = await call(joinStatus, { code: CODE, identity: alice.identity, ticket: "f".repeat(64) });
    const missing = await call(joinStatus, { code: CODE, identity: crypto.randomUUID(), ticket: "f".repeat(64) });
    expect(wrong.result).toEqual({ status: "waiting", locked: false, message: "Rejoining…" });
    expect(missing.result).toEqual(wrong.result);
  });

  it("never issues the host's seat through the guest door", async () => {
    const mallory = (await call(requestJoin, { code: CODE, name: "Mallory" })).result;
    const out = await call(getJoinToken, { code: CODE, identity: USER_A, ticket: mallory.ticket });
    expect(String(out.error)).toMatch(/Join request not found/);
  });

  it("keeps a waiting guest out until the host admits them", async () => {
    const { result: bob } = await call(requestJoin, { code: CODE, name: "Bob" });
    const out = await call(getJoinToken, { code: CODE, identity: bob.identity, ticket: bob.ticket });
    expect(String(out.error)).toMatch(/still waiting/);
  });

  it("lets the real guest check status, rejoin and enter with their ticket", async () => {
    const alice = await admittedGuest("Alice");
    const status = await call(joinStatus, { code: CODE, identity: alice.identity, ticket: alice.ticket });
    expect(status.result).toMatchObject({ status: "admitted" });
    const again = await call(requestJoin, { code: CODE, name: "Alice", ...alice });
    expect(again.result).toMatchObject({ identity: alice.identity, ticket: alice.ticket, status: "admitted" });
    const { result, error } = await call(getJoinToken, { code: CODE, ...alice });
    expect(error).toBeUndefined();
    expect(Object.keys(result).sort()).toEqual(["name", "token", "url"]);
    expect(claims(result.token)).toMatchObject({ sub: alice.identity, name: "Alice", video: { room: CODE, roomJoin: true, roomAdmin: false } });
  });

  it("rejects malformed join input", async () => {
    for (const bad of [{ code: CODE, name: "x".repeat(201) }, { code: "bad code!", name: "A" }, { code: CODE, name: "A", identity: "not-a-uuid", ticket: "0".repeat(64) }, { code: CODE }]) {
      expect((await call(requestJoin, bad)).error).toBeDefined();
    }
    expect((await call(requestJoin, { code: "zzz-zzzz-zzz", name: "A" })).error).toBeDefined();
    expect(seats()).toHaveLength(1);
  });
});

describe("Drive public links open only items their creator owns", () => {
  const token = "ab".repeat(24);
  const item = (owner: string) => ({ id: "44444444-4444-4444-8444-444444444444", owner_id: owner, parent_id: null, kind: "file", name: "plan.pdf", mime: "application/pdf", size: 1, storage_path: `${owner}/f`, trashed_at: null, updated_at: "2026-01-01" });
  const link = { id: "l1", item_id: "44444444-4444-4444-8444-444444444444", owner_id: USER_B, token_hash: sha256(token), password_hash: null, expires_at: null, revoked_at: null, allow_download: true };

  it("opens the owner's own linked file", async () => {
    state.tables = { drive_links: [link], drive_items: [item(USER_B)] };
    const { result } = await call(openPublicLink, { token });
    expect(result).toMatchObject({ status: "ok", item: { name: "plan.pdf" } });
    expect(result.item).not.toHaveProperty("owner_id");
    expect(result.item).not.toHaveProperty("storage_path");
  });

  it("treats a link pointed at someone else's file as gone, with no file details", async () => {
    state.tables = { drive_links: [link], drive_items: [item(USER_A)] };
    const { result } = await call(openPublicLink, { token });
    expect(result).toEqual({ status: "gone" });
  });
});


describe("Booking maps use only a published host location", () => {
  function page(active = true, kind = "in_person") {
    state.tables["booking_pages"] = [{ id: "page-id", slug: "public-page", active }];
    state.tables["booking_event_types"] = [{ page_id: "page-id", slug: "visit", active: true, location_kind: kind, location_detail: "Host public address" }];
  }
  it("allows guests and queries the host address, not visitor text", async () => {
    page();
    expect((await call(bookingPlaceFn, { page: "public-page", type: "visit" })).result).toEqual({ lat: 33.99, lng: -96.37 });
    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(new URL(url).searchParams.get("q")).toBe("Host public address");
    expect(state.publicQuotaCalls.map((a) => a["_limit"])).toEqual([60, 2000]);
    expect((await call(bookingPlaceFn, { page: "public-page", type: "visit", address: "Arbitrary address" })).error).toBeDefined();
    expect(mapboxCalls()).toBe(1);
  });
  it("does not look up inactive pages, missing types or remote meetings", async () => {
    page(false);
    expect((await call(bookingPlaceFn, { page: "public-page", type: "visit" })).result).toBeNull();
    page();
    expect((await call(bookingPlaceFn, { page: "public-page", type: "missing" })).result).toBeNull();
    page(true, "video");
    expect((await call(bookingPlaceFn, { page: "public-page", type: "visit" })).result).toBeNull();
    expect(mapboxCalls()).toBe(0);
  });
  it("fails closed at the global ceiling and on counter failure", async () => {
    page(); state.publicCounts["bookingMap:all:86400"] = 2000;
    expect((await call(bookingPlaceFn, { page: "public-page", type: "visit" })).error).toBeDefined();
    state.publicQuotaError = true;
    expect((await call(bookingPlaceFn, { page: "public-page", type: "visit" })).error).toBeDefined();
    expect(mapboxCalls()).toBe(0);
  });
});
