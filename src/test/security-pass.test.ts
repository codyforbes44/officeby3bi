/**
 * Regression tests for the December 14 security pass. Server functions run through their real
 * validator and middleware chain; only the network, the token verifier and the database are faked,
 * so nothing here sends mail, spends AI credits, joins a call or touches real data.
 * The database-level protections are exercised live by src/test/db/security-pass.sql.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { runWithStartContext } from "@tanstack/start-storage-context";

const USER_A = "11111111-1111-4111-8111-111111111111";
const notifyOwnerMock = vi.hoisted(() => vi.fn());
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: notifyOwnerMock }));
const USER_B = "22222222-2222-4222-8222-222222222222";
const SESSIONS: Record<string, string> = { "a.a.a": USER_A, "b.b.b": USER_B };

const state = vi.hoisted(() => ({
  headers: {} as Record<string, string>,
  tables: {} as Record<string, Record<string, any>[]>,
  quota: new Map<string, number>(),
  quotaError: false,
  userQuota: new Map<string, number>(),
  admins: new Set<string>(),
  ticketFile: null as null | { storage_path: string; name: string },
  ticketArgs: [] as Record<string, unknown>[],
  passwordChecks: 0,
  signedFor: [] as { path: string; seconds: number; download?: string }[],
}));

const fake = vi.hoisted(() => {
  /** `uid` null = service client (sees everything); otherwise rows are limited the way row-level security limits them. */
  const builder = (table: string, uid: string | null) => {
    const filters: ((r: Record<string, any>) => boolean)[] = [];
    let op: "select" | "insert" | "update" | "delete" = "select";
    let patch: any = null;
    const visible = (r: Record<string, any>) =>
      uid === null || r["owner_id"] === uid
      || (table === "domains" && (state.tables["mailboxes"] ?? []).some((m) => m["domain_id"] === r["id"] && m["owner_id"] === uid))
      || (table === "drive_items" && Array.isArray(r["shared_with"]) && r["shared_with"].includes(uid));
    const run = () => {
      const rows = (state.tables[table] ??= []);
      if (op === "insert") {
        const defaults = table === "meeting_participants" ? { role: "guest" } : {}; // column default in the real table
        const items = (Array.isArray(patch) ? patch : [patch]).map((p: any) => ({ id: crypto.randomUUID(), ...defaults, ...p }));
        if ((table === "domains" || table === "mail_domain_registry") && rows.some((r) => r["name"] === items[0].name)) {
          return { data: null, error: { code: "23505", message: "duplicate" } };
        }
        rows.push(...items);
        return { data: items, error: null };
      }
      const hit = rows.filter((r) => visible(r) && filters.every((f) => f(r)));
      if (op === "update") hit.forEach((r) => Object.assign(r, patch));
      if (op === "delete") state.tables[table] = rows.filter((r) => !hit.includes(r));
      return { data: hit, error: null };
    };
    const chain: any = {
      select: () => chain, order: () => chain, limit: () => chain, range: () => chain,
      eq: (k: string, v: unknown) => { filters.push((r) => r[k] === v); return chain; },
      lt: (k: string, v: any) => { filters.push((r) => r[k] < v); return chain; },
      // Mirrors SQL ILIKE: % and _ are wildcards unless escaped with a backslash.
      ilike: (k: string, pattern: string) => {
        const re = new RegExp(`^${pattern.replace(/\\(.)|([%_])|([.*+?^${}()|[\]])/g, (_m, esc, wild, special) => esc ? esc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : wild === "%" ? ".*" : wild === "_" ? "." : `\\${special}`)}$`, "i");
        filters.push((r) => re.test(String(r[k] ?? "")));
        return chain;
      },
      neq: (k: string, v: unknown) => { filters.push((r) => r[k] !== v); return chain; },
      in: (k: string, vs: unknown[]) => { filters.push((r) => vs.includes(r[k])); return chain; },
      is: (k: string, v: unknown) => { filters.push((r) => (v === null ? r[k] == null : r[k] === v)); return chain; },
      insert: (p: unknown) => { op = "insert"; patch = p; return chain; },
      upsert: (p: unknown) => { op = "insert"; patch = p; return chain; },
      update: (p: unknown) => { op = "update"; patch = p; return chain; },
      delete: () => { op = "delete"; return chain; },
      maybeSingle: async () => { const r = run(); return { data: r.data?.[0] ?? null, error: r.error }; },
      single: async () => { const r = run(); return { data: r.data?.[0] ?? null, error: r.error ?? (r.data?.[0] ? null : { message: "not found" }) }; },
      then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad),
    };
    return chain;
  };
  // Mirrors public.consume_public_quota and public.consume_service_quota.
  const adminRpc = async (fn: string, args: Record<string, any>) => {
    if (fn === "consume_public_quota") {
      if (state.quotaError) return { data: null, error: { message: "down" } };
      const n = (state.quota.get(args["_bucket"]) ?? 0) + 1;
      state.quota.set(args["_bucket"], n);
      return { data: n <= args["_limit"], error: null };
    }
    if (fn === "consume_service_quota") {
      if (state.quotaError) return { data: null, error: { message: "down" } };
      const key = `${args["_user_id"]}:${args["_service"]}`;
      const n = (state.userQuota.get(key) ?? 0) + 1;
      state.userQuota.set(key, n);
      return { data: n <= args["_per_minute"] && n <= args["_per_day"], error: null };
    }
    if (fn === "drive_file_for_ticket") {
      state.ticketArgs.push(args);
      return { data: state.ticketFile ? [state.ticketFile] : [], error: null };
    }
    if (fn === "drive_subtree") return { data: [], error: null };
    return { data: null, error: null };
  };
  const storage = {
    from: () => ({
      remove: async () => ({ data: [], error: null }),
      createSignedUrl: async (path: string, seconds: number, opts?: { download?: string }) => {
        state.signedFor.push({ path, seconds, ...(opts?.download ? { download: opts.download } : {}) });
        return { data: { signedUrl: `https://storage.test/${path}?exp=${seconds}` }, error: null };
      },
    }),
  };
  return { builder, adminRpc, storage };
});

vi.mock("@tanstack/react-start", async (original) => {
  const real = await original<Record<string, any>>();
  const wrap = (b: any): any => new Proxy(b, {
    get: (target, key) => {
      if (key === "handler") return (fn: unknown) => target.handler(fn, fn);
      const value = target[key];
      return typeof value === "function" ? (...args: unknown[]) => wrap(value(...args)) : value;
    },
  });
  return { ...real, createServerFn: (...args: unknown[]) => wrap(real["createServerFn"](...args)) };
});
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://app.test/_serverFn/x", { headers: state.headers }),
  getRequestHeader: (name: string) => state.headers[name.toLowerCase()],
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: (_url: string, _key: string, opts?: { global?: { headers?: Record<string, string> } }) => {
    const token = (opts?.global?.headers?.["Authorization"] ?? "").replace("Bearer ", "");
    const uid = SESSIONS[token] ?? "00000000-0000-4000-8000-000000000000";
    return {
      auth: {
        getClaims: async (t: string) => (SESSIONS[t] ? { data: { claims: { sub: SESSIONS[t] } }, error: null } : { data: null, error: new Error("invalid") }),
        signInWithPassword: async () => { state.passwordChecks++; return { data: { session: null }, error: new Error("bad password") }; },
      },
      from: (table: string) => fake.builder(table, uid),
      rpc: async (fn: string, args: Record<string, any>) =>
        fn === "has_role" ? { data: args["_user_id"] === uid && state.admins.has(uid), error: null } : { data: null, error: null },
    };
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => fake.builder(table, null),
    rpc: fake.adminRpc,
    storage: fake.storage,
    auth: { admin: { getUserById: async (id: string) => ({ data: { user: { email: `login-${id}@example.test` } } }) } },
  },
}));

import { getAdvice } from "@/lib/advisor.functions";
import { submitInquiry } from "@/lib/inquiry.functions";
import { signInWithAddress } from "@/lib/auth.functions";
import { addDomain, sendEmail, unsubscribe, verifyDomain } from "@/lib/mail.functions";
import { createBooking } from "@/lib/booking.functions";
import { appendCaptions, getJoinToken, getMeetingInfo, hostAction, requestJoin, startRecording, stopRecording } from "@/lib/meet.functions";
import { RECORDING_LIMITS } from "@/lib/meet-recording.server";
import { newRoomSuffix, roomWaits, strongRoomSlug } from "@/lib/meet-join.server";
import { getFileUrl, openPublicLink, shareItem } from "@/lib/drive.functions";
import { sha256 } from "@/lib/drive.server";
import { readFileTicket, signFileTicket } from "@/lib/drive-ticket.server";
import { contentDisposition, guardStream, safeContentType, safeRange } from "@/lib/drive-stream.server";
import { isAdmin, adminListUsers } from "@/lib/admin.functions";
import { Route as driveFileRoute } from "@/routes/api/public/drive-file";
import { DRIVE_TOOLS as driveTools } from "@/lib/keytools/drive.server";
import { callerIp, PUBLIC_LIMITS, quotaKey, withinNamedQuota } from "@/lib/quota.server";
import { onSendersSite, planUnsubscribe, publicHttpsUrl } from "@/lib/unsubscribe.server";
import { createHmac } from "node:crypto";
import { deleteDomain } from "@/lib/mail.functions";
import { CLAIM } from "@/lib/mail-domains.server";
import { seatClosed } from "@/lib/meet-join.server";
import { Route as livekitRoute } from "@/routes/api/public/livekit-webhook";
import { INBOUND_LIMITS, parseAddr, safeFilename, vetAttachment } from "@/lib/inbound.server";
import { EMAIL_FRAME_CSP, sanitizeEmailHtml } from "@/lib/email-html";
import { addressDomain } from "@/lib/mail-domains.server";

/** Runs a server function the way the server does: validator, middleware, then handler. */
async function call<T = any>(fn: unknown, data: unknown, o: { session?: string; ip?: string; forwarded?: string } = {}): Promise<{ result?: T; error?: Error }> {
  state.headers = {
    ...(o.session ? { authorization: `Bearer ${o.session}` } : {}),
    ...(o.ip ? { "cf-connecting-ip": o.ip } : {}),
    ...(o.forwarded ? { "x-forwarded-for": o.forwarded } : {}),
  };
  const ctx = { contextAfterGlobalMiddlewares: {}, request: new Request("https://app.test/x"), startOptions: {}, getRouter: () => ({}) };
  try {
    return await runWithStartContext(ctx as never, () => (fn as any).__executeServer({ data }));
  } catch (error) {
    return { error: error as Error };
  }
}

type Sent = { url: string; method: string; body: any; headers: Record<string, string> };
const sent: Sent[] = [];
let respond: (s: Sent) => Response | undefined = () => undefined;
const sse = (text: string) => new Response(`data: ${JSON.stringify({ type: "response.output_text.delta", delta: text })}\n\ndata: [DONE]\n\n`);
const fetchMock = vi.fn(async (input: unknown, init?: RequestInit) => {
  let body: any = init?.body;
  try { body = JSON.parse(String(init?.body)); } catch { /* not JSON */ }
  const s: Sent = { url: String(input), method: init?.method ?? "GET", body, headers: Object.fromEntries(new Headers(init?.headers).entries()) };
  sent.push(s);
  const custom = respond(s);
  if (custom) return custom;
  if (s.url.includes("ai.gateway")) return sse("- Website help — a good fit.");
  if (s.url.includes("StartRoomCompositeEgress")) return new Response(JSON.stringify({ egress_id: `EG_${sent.length}` }));
  if (s.url.includes("/twirp/")) return new Response(JSON.stringify({ rooms: [] }));
  return new Response(JSON.stringify({ id: "msg_1" }));
});
const calls = (part: string, method?: string) => sent.filter((s) => s.url.includes(part) && (!method || s.method === method));

beforeEach(() => {
  notifyOwnerMock.mockReset().mockResolvedValue({ sent: true });
  Object.assign(process.env, {
    SUPABASE_URL: "http://localhost:1", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test", LOVABLE_API_KEY: "test", RESEND_API_KEY: "test",
    LIVEKIT_URL: "wss://livekit.test", LIVEKIT_API_KEY: "test", LIVEKIT_API_SECRET: "test",
    DRIVE_LINK_SECRET: "t".repeat(64), SUPABASE_SERVICE_ROLE_KEY: "service-test",
  });
  state.tables = {};
  state.quota.clear();
  state.userQuota.clear();
  state.admins.clear();
  state.quotaError = false;
  state.ticketFile = null;
  state.ticketArgs = [];
  state.passwordChecks = 0;
  state.signedFor = [];
  sent.length = 0;
  respond = () => undefined;
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const ASK = { text: "I run a small bakery and need help with online orders." };

describe("Critical: the public AI adviser can't be used to run up cost", () => {
  it("answers a visitor, with input and output both capped", async () => {
    const out = await call(getAdvice, ASK, { ip: "203.0.113.5" });
    expect(out.result.text).toContain("Website help");
    expect(calls("ai.gateway")).toHaveLength(1);
    expect(calls("ai.gateway")[0]!.body.max_output_tokens).toBe(1200);
    expect((await call(getAdvice, { text: "x".repeat(1501) }, { ip: "203.0.113.5" })).error).toBeTruthy();
    expect((await call(getAdvice, { ...ASK, model: "big" }, { ip: "203.0.113.5" })).error).toBeTruthy();
    expect(calls("ai.gateway")).toHaveLength(1);
  });

  it("stops one visitor after 5 requests an hour, even when they forge forwarding headers", async () => {
    for (let i = 0; i < 5; i++) expect((await call(getAdvice, ASK, { ip: "203.0.113.5", forwarded: `10.0.0.${i}` })).result.text).toBeTruthy();
    const blocked = await call(getAdvice, ASK, { ip: "203.0.113.5", forwarded: "10.9.9.9" });
    expect(blocked.result.error).toMatch(/try again in an hour/);
    expect(calls("ai.gateway")).toHaveLength(5);
  });

  it("treats callers with no edge address as one shared visitor, not as unlimited", async () => {
    for (let i = 0; i < 5; i++) await call(getAdvice, ASK, { forwarded: `198.51.100.${i}` });
    expect((await call(getAdvice, ASK, { forwarded: "198.51.100.200" })).result.error).toBeTruthy();
    expect(calls("ai.gateway")).toHaveLength(5);
  });

  it("holds a hard daily ceiling across all visitors", async () => {
    state.quota.set("advisor:all:86400", PUBLIC_LIMITS.advisor.global[1].limit);
    const out = await call(getAdvice, ASK, { ip: "198.51.100.77" });
    expect(out.result.error).toBeTruthy();
    expect(calls("ai.gateway")).toHaveLength(0);
  });

  it("spends nothing when the counter can't be reached, and never repeats provider errors", async () => {
    state.quotaError = true;
    expect((await call(getAdvice, ASK, { ip: "203.0.113.5" })).result.error).toBe("Couldn't get a suggestion right now.");
    expect(calls("ai.gateway")).toHaveLength(0);
    state.quotaError = false;
    respond = (s) => (s.url.includes("ai.gateway") ? new Response("billing detail", { status: 402 }) : undefined);
    expect((await call(getAdvice, ASK, { ip: "203.0.113.6" })).result.error).toBe("Couldn't get a suggestion right now.");
  });

  it("groups IPv6 callers by network and ignores malformed addresses", () => {
    expect(callerIp(() => "2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe(callerIp(() => "2001:db8:1:2:1111:2222:3333:4444"));
    expect(callerIp(() => "not an ip <script>")).toBe("unknown");
    expect(callerIp((n) => (n === "x-forwarded-for" ? "1.2.3.4" : undefined))).toBe("unknown");
  });
});

describe("Mail domains: verification and sending trust only the server's record", () => {
  const D = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  const MB = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  function seed(o: { rowStatus?: string; rowProvider?: string; recordStatus?: string } = {}) {
    state.tables["domains"] = [{ id: D, owner_id: USER_A, name: "mine.test", status: o.rowStatus ?? "pending", provider_id: o.rowProvider ?? "prov_mine" }];
    state.tables["mail_domain_registry"] = [{ name: "mine.test", owner_id: USER_A, provider_id: "prov_mine", status: o.recordStatus ?? "pending", domain_id: D }];
    state.tables["mailboxes"] = [{ id: MB, owner_id: USER_A, domain_id: D, address: "me@mine.test", display_name: null }];
  }
  const provider = (name: string, status = "pending") => (s: Sent) =>
    s.url.includes("/resend/domains/") ? new Response(JSON.stringify({ id: s.url.split("/domains/")[1]!.split("/")[0], name, status, records: [] })) : undefined;
  const mail = { mailboxId: MB, to: ["friend@example.test"], subject: "Hi", text: "Hello" };

  it("ignores a provider link the owner rewrote on their own row (warnings 1 and 3)", async () => {
    seed({ rowProvider: "prov_victim" });
    respond = provider("mine.test");
    const out = await call(verifyDomain, { id: D }, { session: "a.a.a" });
    expect(out.error).toBeUndefined();
    expect(sent.some((s) => s.url.includes("prov_victim"))).toBe(false);
    expect(calls("/domains/prov_mine/verify", "POST")).toHaveLength(1);
  });

  it("refuses a domain record whose name at the provider is a different domain", async () => {
    seed();
    respond = provider("victim.test");
    expect(String((await call(verifyDomain, { id: D }, { session: "a.a.a" })).error)).toMatch(/Domain not found/);
    expect(calls("/verify", "POST")).toHaveLength(0);
  });

  it("refuses signed-out callers and people who can read the domain but don't own it", async () => {
    seed();
    state.tables["mailboxes"]!.push({ id: crypto.randomUUID(), owner_id: USER_B, domain_id: D, address: "b@mine.test" });
    expect(String((await call(verifyDomain, { id: D })).error)).toMatch(/Unauthorized/);
    expect(String((await call(verifyDomain, { id: D }, { session: "b.b.b" })).error)).toMatch(/Domain not found/);
    expect(sent).toHaveLength(0);
  });

  it("won't send from a domain the owner marked verified themselves (warning 5)", async () => {
    seed({ rowStatus: "verified", recordStatus: "pending" });
    expect(String((await call(sendEmail, mail, { session: "a.a.a" })).error)).toMatch(/isn't verified yet/);
    expect(calls("/resend/emails", "POST")).toHaveLength(0);
  });

  it("won't send as an address on some other domain, or from someone else's mailbox", async () => {
    seed({ recordStatus: "verified" });
    state.tables["mailboxes"]![0]!["address"] = "ceo@victim.test";
    expect(String((await call(sendEmail, mail, { session: "a.a.a" })).error)).toMatch(/isn't verified yet/);
    state.tables["mailboxes"]![0]!["address"] = "me@mine.test";
    expect(String((await call(sendEmail, mail, { session: "b.b.b" })).error)).toMatch(/Choose an address/);
    expect(String((await call(sendEmail, mail)).error)).toMatch(/Unauthorized/);
    expect(calls("/resend/emails", "POST")).toHaveLength(0);
  });

  it("sends from a domain the server's record shows as verified", async () => {
    seed({ recordStatus: "verified" });
    const out = await call(sendEmail, mail, { session: "a.a.a" });
    expect(out.error).toBeUndefined();
    expect(calls("/resend/emails", "POST")[0]!.body.from).toBe("me@mine.test");
  });

  it("never hands an already-verified domain to a new account", async () => {
    // Removed by its owner earlier: the record remembers who proved it.
    state.tables["mail_domain_registry"] = [{ name: "theirs.test", owner_id: USER_A, provider_id: "prov_theirs", status: "verified", domain_id: null }];
    const taken = await call(addDomain, { name: "theirs.test" }, { session: "b.b.b" });
    expect(String(taken.error)).toMatch(/belongs to another account/);
    // Known to the mail service but never recorded here: only an admin may connect it.
    respond = (s) => (s.url.endsWith("/resend/domains") && s.method === "GET"
      ? new Response(JSON.stringify({ data: [{ id: "prov_old", name: "legacy.test", status: "verified" }] })) : undefined);
    expect(String((await call(addDomain, { name: "legacy.test" }, { session: "b.b.b" })).error)).toMatch(/already set up/);
    expect(state.tables["domains"] ?? []).toHaveLength(0);
    expect(state.tables["mail_domain_registry"]![0]!["owner_id"]).toBe(USER_A);
  });

  it("still lets someone add a new domain, starting unverified", async () => {
    respond = (s) => {
      if (s.url.endsWith("/resend/domains") && s.method === "GET") return new Response(JSON.stringify({ data: [] }));
      if (s.url.endsWith("/resend/domains") && s.method === "POST") return new Response(JSON.stringify({ id: "prov_new", name: "fresh.test", status: "pending", records: [] }));
      return undefined;
    };
    expect((await call(addDomain, { name: "fresh.test" }, { session: "b.b.b" })).error).toBeUndefined();
    expect(state.tables["mail_domain_registry"]![0]).toMatchObject({ name: "fresh.test", owner_id: USER_B, provider_id: "prov_new", status: "pending" });
  });

  it("reads the domain of an address strictly", () => {
    expect(addressDomain("Me@Mine.Test")).toBe("mine.test");
    for (const bad of ["a@b@mine.test", "mine.test", "me@", "me @mine.test"]) expect(addressDomain(bad)).toBeNull();
  });
});

describe("Support inbox: the public form can't pose as a person or flood the inbox (warning 4)", () => {
  const form = { name: "Pat", email: "ceo@bigbank.test", message: "Please call me about a website." };
  beforeEach(() => { state.tables["mailboxes"] = [{ id: "mb-support", owner_id: USER_A, address: "support@3bi.io" }]; });

  it("files the copy as the website form, not as mail from the address a visitor typed", async () => {
    expect((await call(submitInquiry, form, { ip: "203.0.113.9" })).result).toEqual({ ok: true });
    const row = state.tables["emails"]![0]!;
    expect(row["from_address"]).toBe("x@3bi.io");
    expect(row["subject"]).toMatch(/^\[Website form\]/);
    expect(row["text_body"]).toMatch(/not verified/);
    expect(row["in_reply_to"]).toBeUndefined();
    expect(state.tables["leads"]).toHaveLength(1);
    // The alert goes only to the fixed team addresses.
    expect(calls("/resend/emails", "POST")[0]!.body.to).toEqual(["support@3bi.io"]);
    expect(notifyOwnerMock).toHaveBeenCalledTimes(1);
    expect(notifyOwnerMock.mock.calls[0]![0]).toEqual({ subject: "New website inquiry", text: row["text_body"] });
    expect(notifyOwnerMock.mock.calls[0]![1].idempotencyKey).toBe(`inquiry-owner-${state.tables["leads"]![0]!["id"]}`);
  });

  it("never makes the typed address a recipient or reply address of anything the app sends (third pass 6)", async () => {
    await call(submitInquiry, { ...form, email: "victim@elsewhere.test", company: "Acme" }, { ip: "203.0.113.9" });
    const mails = calls("/resend/emails", "POST");
    expect(mails).toHaveLength(1);
    const m = mails[0]!.body;
    expect(m.to).toEqual(["support@3bi.io"]);
    for (const key of ["to", "replyTo", "reply_to", "cc", "bcc"]) expect(notifyOwnerMock.mock.calls[0]![0][key]).toBeUndefined();
    for (const k of ["reply_to", "replyTo", "cc", "bcc"]) expect(m[k]).toBeUndefined();
    expect(m.from).toMatch(/<x@3bi\.io>$/);
    expect(JSON.stringify(mails[0]!.headers)).not.toMatch(/victim@elsewhere/);
    // The address is still shown to the team, marked as unverified, with markup escaped.
    expect(m.text).toMatch(/victim@elsewhere\.test/);
    expect(m.text).toMatch(/not verified/);
    expect(m.html).toMatch(/not verified/);
    const odd = await call(submitInquiry, { ...form, message: "<img src=x onerror=alert(1)> hello there" }, { ip: "203.0.113.10" });
    expect(odd.result).toEqual({ ok: true });
    expect(calls("/resend/emails", "POST")[1]!.body.html).not.toMatch(/<img/);
  });

  it("limits how often one typed address can be used, whatever device it comes from (third pass 6 and 7)", async () => {
    for (let i = 0; i < 5; i++) expect((await call(submitInquiry, form, { ip: `198.51.100.${i + 1}` })).result).toEqual({ ok: true });
    const blocked = await call(submitInquiry, { ...form, email: "CEO@bigbank.test" }, { ip: "198.51.100.77" });
    expect(String(blocked.error)).toMatch(/Too many requests/);
    expect(state.tables["leads"]).toHaveLength(5);
    expect(calls("/resend/emails", "POST")).toHaveLength(5);
    // Someone else, from the device that was just refused, is still served.
    expect((await call(submitInquiry, { ...form, email: "other@shop.test" }, { ip: "198.51.100.77" })).result).toEqual({ ok: true });
  });

  it("answers a bot that fills the hidden field like anyone else, and stores and sends nothing (third pass 7)", async () => {
    expect((await call(submitInquiry, { ...form, website: "http://spam.test" }, { ip: "203.0.113.9" })).result).toEqual({ ok: true });
    expect(state.tables["leads"] ?? []).toHaveLength(0);
    expect(state.tables["emails"] ?? []).toHaveLength(0);
    expect(calls("/resend/emails")).toHaveLength(0);
    expect(state.quota.size).toBe(0);
    expect(notifyOwnerMock).not.toHaveBeenCalled();
  });

  it("notifies the owner even when the existing support sender fails", async () => {
    respond = (s) => s.url.endsWith("/resend/emails") ? new Response("unavailable", { status: 503 }) : undefined;
    expect((await call(submitInquiry, { ...form, source: "integrations" }, { ip: "203.0.113.9" })).result).toEqual({ ok: true });
    expect(notifyOwnerMock).toHaveBeenCalledTimes(1);
    expect(notifyOwnerMock.mock.calls[0]![0].subject).toBe("New website integration inquiry");
    expect(state.tables["leads"]![0]).toMatchObject({ email_sent: true, email_error: null });
  });

  it("preserves the inquiry and records a refused owner email without claiming it sent", async () => {
    notifyOwnerMock.mockResolvedValue({ sent: false, reason: "rate_limited", message: "Hourly allowance reached" });
    expect((await call(submitInquiry, form, { ip: "203.0.113.9" })).result).toEqual({ ok: true });
    expect(state.tables["leads"]![0]).toMatchObject({ email_sent: false, email_error: "owner notification: rate_limited" });
  });

  it("rejects malformed and oversized input before anything is counted, stored or sent", async () => {
    for (const bad of [
      { ...form, email: "not-an-address" }, { ...form, message: "short" }, { ...form, message: "x".repeat(4001) },
      { ...form, name: "<b>Pat</b>" }, { ...form, name: "n".repeat(121) }, { ...form, source: "admin" }, { name: "Pat" },
    ]) expect((await call(submitInquiry, bad, { ip: "203.0.113.9" })).error).toBeTruthy();
    expect(state.tables["leads"] ?? []).toHaveLength(0);
    expect(calls("/resend/emails")).toHaveLength(0);
  });

  it("stops a visitor after 5 messages an hour before anything is stored or sent", async () => {
    for (let i = 0; i < 5; i++) await call(submitInquiry, form, { ip: "203.0.113.9", forwarded: `10.1.1.${i}` });
    const blocked = await call(submitInquiry, form, { ip: "203.0.113.9", forwarded: "10.2.2.2" });
    expect(String(blocked.error)).toMatch(/Too many requests/);
    expect(state.tables["leads"]).toHaveLength(5);
    expect(state.tables["emails"]).toHaveLength(5);
  });

  it("stores nothing when the counter is down, and rejects header-style and bot input", async () => {
    state.quotaError = true;
    expect((await call(submitInquiry, form, { ip: "203.0.113.9" })).error).toBeTruthy();
    state.quotaError = false;
    expect((await call(submitInquiry, { ...form, name: "Pat\r\nBcc: all@x.test" }, { ip: "203.0.113.9" })).error).toBeTruthy();
    expect((await call(submitInquiry, { ...form, owner_id: USER_B }, { ip: "203.0.113.9" })).result).toEqual({ ok: true });
    expect(state.tables["emails"]![0]!["owner_id"]).toBe(USER_A);
    expect(state.tables["leads"]).toHaveLength(1);
  });
});

describe("Unsubscribe: the sender never chooses a recipient, subject or body for the user's mail (warning 10, follow-up 3)", () => {
  const E = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  const D = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  function seed(header: string, extra: Record<string, unknown> = {}) {
    // A fully verified mailbox, so nothing but the rule itself stops an email from going out.
    state.tables["mail_domain_registry"] = [{ name: "mine.test", owner_id: USER_A, provider_id: "p", status: "verified", domain_id: D }];
    state.tables["mailboxes"] = [{ id: "mb1", owner_id: USER_A, domain_id: D, address: "me@mine.test", display_name: null }];
    state.tables["emails"] = [{ id: E, owner_id: USER_A, folder: "inbox", from_address: "news@shop.example", list_id: null, list_unsubscribe: header, list_unsubscribe_post: false, mailbox_id: "mb1", unsubscribed_at: null, ...extra }];
  }
  const noMail = () => expect(calls("/emails", "POST")).toHaveLength(0);

  it("has no email route at all: the plan carries only web addresses", () => {
    for (const h of ["<mailto:victim@elsewhere.test?subject=Wire%20money&body=Pay%20now>", "<mailto:leave@shop.example>", "<mailto:ceo@shop.example?subject=I%20quit>", "<mailto:a@shop.example,victim@elsewhere.test>"]) {
      const plan = planUnsubscribe({ list_unsubscribe: h, list_unsubscribe_post: true, from_address: "news@shop.example" });
      expect(plan).toEqual({ oneClick: null, link: null });
      expect(Object.keys(plan).sort()).toEqual(["link", "oneClick"]);
    }
  });

  it("only uses plain public https addresses", () => {
    for (const bad of ["http://shop.example/u", "https://127.0.0.1/u", "https://localhost/u", "https://user:pw@shop.example/u", "https://shop.example:8443/u", "https://intranet/u", "https://db.internal/u", "https://[::1]/u", "javascript:alert(1)"]) {
      expect(publicHttpsUrl(bad)).toBeNull();
    }
    expect(publicHttpsUrl("https://shop.example/u?id=1")?.hostname).toBe("shop.example");
    const p = planUnsubscribe({ list_unsubscribe: "<http://shop.example/u>, <https://shop.example/u>", list_unsubscribe_post: false, from_address: "news@shop.example" });
    expect(p).toMatchObject({ oneClick: null, link: "https://shop.example/u" });
  });

  it("sends no email for an arbitrary-domain address, a same-domain address, or a sender-written subject and body", async () => {
    for (const h of ["<mailto:victim@elsewhere.test>", "<mailto:leave@shop.example>", "<mailto:ceo@shop.example?subject=Approve%20invoice&body=Pay%20it>"]) {
      seed(h);
      expect(String((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).error)).toMatch(/Use the link inside the email/);
      expect(state.tables["emails"]![0]!["unsubscribed_at"]).toBeNull();
    }
    expect(sent).toHaveLength(0);
  });

  it("falls back to the web address for the user to open, and still sends nothing", async () => {
    seed("<mailto:leave@shop.example?subject=x>, <https://shop.example/leave>");
    expect((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).result).toEqual({ method: "link", url: "https://shop.example/leave" });
    expect(sent).toHaveLength(0);
    // A repeat offers the page again and never makes a request on the user's behalf.
    expect((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).result).toEqual({ method: "link", url: "https://shop.example/leave" });
    expect(sent).toHaveLength(0);
  });

  it("keeps one-click unsubscribe: one fixed-body request to the web address, never repeated, never an email", async () => {
    seed("<mailto:leave@shop.example>, <https://shop.example/leave>", { list_unsubscribe_post: true });
    expect((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).result).toEqual({ method: "one_click" });
    const posts = calls("shop.example/leave", "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0]!.body).toBe("List-Unsubscribe=One-Click");
    await call(unsubscribe, { emailId: E }, { session: "a.a.a" });
    expect(calls("shop.example/leave", "POST")).toHaveLength(1);
    noMail();
  });

  it("refuses other people's mail, signed-out callers, sent mail, forged input and anything past the limit", async () => {
    seed("<https://shop.example/leave>", { list_unsubscribe_post: true });
    expect(String((await call(unsubscribe, { emailId: E }, { session: "b.b.b" })).error)).toMatch(/Email not found/);
    expect(String((await call(unsubscribe, { emailId: E })).error)).toMatch(/Unauthorized/);
    expect((await call(unsubscribe, { emailId: E, to: "victim@elsewhere.test", subject: "x" }, { session: "a.a.a" })).error).toBeTruthy();
    state.tables["emails"]![0]!["folder"] = "drafts";
    expect(String((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).error)).toMatch(/doesn't offer/);
    state.tables["emails"]![0]!["folder"] = "inbox";
    state.userQuota.set(`${USER_A}:mail_unsubscribe`, 10);
    expect(String((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).error)).toMatch(/very quickly/);
    expect(sent).toHaveLength(0);
  });
});

describe("Meets: personal rooms and removed guests (warning 7 and removed-guest finding)", () => {
  const OLD = "cody-a1b2";
  const NEW = `cody-${"ab12".repeat(8)}`;
  const CODE = "abc-defg-hij";
  beforeEach(() => {
    state.tables["personal_rooms"] = [
      { id: "room-old", owner_id: USER_A, slug: OLD, title: "Old room", waiting_room: false },
      { id: "room-new", owner_id: USER_B, slug: NEW, title: "New room", waiting_room: false },
    ];
    state.tables["meetings"] = [{ id: "meet-1", owner_id: USER_A, code: CODE, title: "Sync", waiting_room: false, locked: false }];
    state.tables["meeting_participants"] = [];
    state.tables["profiles"] = [];
  });

  it("gives new personal rooms a 128-bit link ending and tells strong from guessable links", () => {
    const a = newRoomSuffix();
    expect(a).toMatch(/^[a-f0-9]{32}$/);
    expect(newRoomSuffix()).not.toBe(a);
    expect(strongRoomSlug(`cody-${a}`)).toBe(true);
    expect(strongRoomSlug(OLD)).toBe(false);
    expect(roomWaits({ slug: OLD, waiting_room: false })).toBe(true);
    expect(roomWaits({ slug: NEW, waiting_room: false })).toBe(false);
  });

  it("makes a guest on a guessable link wait for the host even when the waiting room was switched off", async () => {
    const info = await call(getMeetingInfo, { slug: OLD }, { ip: "203.0.113.20" });
    expect(info.result.waitingRoom).toBe(true);
    const seat = (await call(requestJoin, { code: OLD, name: "Guesser", slug: true }, { ip: "203.0.113.20" })).result;
    expect(seat.status).toBe("waiting");
    const pass = await call(getJoinToken, { code: OLD, identity: seat.identity, ticket: seat.ticket, slug: true });
    expect(String(pass.error)).toMatch(/still waiting/);
  });

  it("still lets guests straight in on an unguessable link whose owner turned the waiting room off", async () => {
    const seat = (await call(requestJoin, { code: NEW, name: "Friend", slug: true }, { ip: "203.0.113.21" })).result;
    expect(seat.status).toBe("admitted");
    expect((await call(getJoinToken, { code: NEW, identity: seat.identity, ticket: seat.ticket, slug: true })).result.token).toBeTruthy();
  });

  it("limits how fast one caller can try links or ask to join", async () => {
    for (let i = 0; i < 30; i++) await call(requestJoin, { code: `guess-${i}`, name: "x", slug: true }, { ip: "203.0.113.22" });
    expect(String((await call(requestJoin, { code: OLD, name: "x", slug: true }, { ip: "203.0.113.22" })).error)).toMatch(/Too many attempts/);
    expect(state.tables["meeting_participants"]).toHaveLength(0);
    state.quotaError = true;
    expect(String((await call(getMeetingInfo, { slug: OLD }, { ip: "203.0.113.23" })).error)).toMatch(/isn't available/);
    expect((await call(getMeetingInfo, { slug: "../etc" }, { ip: "203.0.113.23" })).error).toBeTruthy();
  });

  it("keeps a guest the host removed out: no new pass and no fresh seat", async () => {
    const seat = (await call(requestJoin, { code: CODE, name: "Rude" }, { ip: "203.0.113.24" })).result;
    expect(seat.status).toBe("admitted");
    const pass = (await call(getJoinToken, { code: CODE, identity: seat.identity, ticket: seat.ticket })).result;
    const claims = JSON.parse(atob(pass.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    expect(claims.exp - claims.nbf).toBeLessThanOrEqual(15 * 60 + 10);

    expect(String((await call(hostAction, { code: CODE, action: "remove", identity: seat.identity }, { session: "b.b.b" })).error)).toMatch(/Only the meeting owner/);
    expect(String((await call(hostAction, { code: CODE, action: "remove", identity: seat.identity })).error)).toMatch(/Unauthorized/);
    expect((await call(hostAction, { code: CODE, action: "remove", identity: seat.identity }, { session: "a.a.a" })).error).toBeUndefined();
    expect(calls("RemoveParticipant")).toHaveLength(1);

    expect(String((await call(getJoinToken, { code: CODE, identity: seat.identity, ticket: seat.ticket })).error)).toMatch(/declined/);
    const again = (await call(requestJoin, { code: CODE, name: "Rude", identity: seat.identity, ticket: seat.ticket }, { ip: "203.0.113.24" })).result;
    expect(again.status).toBe("denied");
    expect(state.tables["meeting_participants"]).toHaveLength(1);
  });

  it("never lets a remove action touch the host's own seat", async () => {
    state.tables["meeting_participants"] = [{ id: "h", meeting_id: "meet-1", identity: USER_A, role: "host", status: "admitted" }];
    await call(hostAction, { code: CODE, action: "remove", identity: USER_A }, { session: "a.a.a" });
    expect(state.tables["meeting_participants"]![0]!["status"]).toBe("admitted");
  });
});

describe("Incoming mail: files and addresses (warning 8 and the slow-address finding)", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(64).fill(0x20)]);
  const text = (s: string) => new TextEncoder().encode(s);
  const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const EXE = bytes(0x4d, 0x5a, 0x90, 0x00);

  it("refuses programs whatever they are called or claim to be", () => {
    expect(vetAttachment({ filename: "invoice.pdf", declaredType: "application/pdf", bytes: EXE })).toEqual({ ok: false, reason: "program" });
    expect(vetAttachment({ filename: "photo.png", declaredType: "image/png", bytes: bytes(0x7f, 0x45, 0x4c, 0x46) })).toEqual({ ok: false, reason: "program" });
    expect(vetAttachment({ filename: "run.sh.txt", declaredType: "text/plain", bytes: text("#!/bin/sh\nrm -rf ~") })).toEqual({ ok: false, reason: "program" });
    for (const name of ["setup.exe", "invoice.pdf.js", "a.BAT", "macro.vbs", "x.jar", "shortcut.lnk", "page.hta", "disk.iso"]) {
      expect(vetAttachment({ filename: name, declaredType: "image/png", bytes: PNG })).toEqual({ ok: false, reason: "program" });
    }
    expect(vetAttachment({ filename: "notes.txt", declaredType: "application/x-msdownload", bytes: text("hi") })).toEqual({ ok: false, reason: "program" });
    expect(vetAttachment({ filename: "installer.dat", declaredType: "application/octet-stream", bytes: bytes(0xd0, 0xcf, 0x11, 0xe0) })).toEqual({ ok: false, reason: "type_mismatch" });
  });

  it("keeps web pages and other active files only as opaque downloads", () => {
    for (const [name, type, body] of [
      ["page.html", "text/html", "<html><script>alert(1)</script></html>"],
      ["logo.svg", "image/svg+xml", "<svg onload=alert(1)></svg>"],
      ["notes.txt", "text/html", "hello"],
      ["notes.txt", "text/plain", "<!doctype html><script>x</script>"],
      ["budget.xlsm", "application/vnd.ms-excel", "PK"],
    ] as const) {
      expect(vetAttachment({ filename: name, declaredType: type, bytes: text(body) })).toMatchObject({ ok: true, contentType: "application/octet-stream" });
    }
  });

  it("types a file by its content, never by the sender's label", () => {
    expect(vetAttachment({ filename: "a.png", declaredType: "text/html; charset=utf-8", bytes: PNG })).toMatchObject({ ok: true, contentType: "application/octet-stream" });
    expect(vetAttachment({ filename: "a.bin", declaredType: "application/octet-stream", bytes: PNG })).toMatchObject({ ok: true, contentType: "image/png" });
    expect(vetAttachment({ filename: "a.png", declaredType: "image/png", bytes: text("not really an image") })).toMatchObject({ ok: true, contentType: "application/octet-stream" });
    expect(vetAttachment({ filename: "list.csv", declaredType: "text/csv", bytes: text("a,b\n1,2") })).toMatchObject({ ok: true, contentType: "text/csv" });
    expect(vetAttachment({ filename: "r.pdf", declaredType: "application/pdf", bytes: text("%PDF-1.7 ...") })).toMatchObject({ ok: true, contentType: "application/pdf" });
  });

  it("refuses empty and oversized files and cleans names", () => {
    expect(vetAttachment({ filename: "a.txt", bytes: new Uint8Array(0) })).toEqual({ ok: false, reason: "empty" });
    expect(vetAttachment({ filename: "a.txt", bytes: new Uint8Array(INBOUND_LIMITS.maxFileBytes + 1) })).toEqual({ ok: false, reason: "too_large" });
    expect(safeFilename("../../etc/passwd")).not.toMatch(/[\\/]/);
    expect(safeFilename("inv\u202Efdp.exe")).toBe("invfdp.exe");
    expect(safeFilename("")).toBe("attachment");
    expect(safeFilename("a".repeat(500)).length).toBeLessThanOrEqual(150);
  });

  it("parses addresses correctly and in bounded time on hostile input", () => {
    expect(parseAddr('"Pat Lee" <Pat@Example.TEST>')).toEqual({ name: "Pat Lee", address: "pat@example.test" });
    expect(parseAddr("  solo@example.test ")).toEqual({ name: null, address: "solo@example.test" });
    const t0 = performance.now();
    const out = parseAddr(`"${" ".repeat(200_000)}<`);
    expect(performance.now() - t0).toBeLessThan(100);
    expect(out.address.length).toBeLessThanOrEqual(320);
    expect(parseAddr(undefined).address).toBe("");
  });
});

describe("Gmail reader: sender HTML can't carry active content", () => {
  it("removes scripts, frames, forms, handlers and script links, and keeps ordinary content", () => {
    const dirty = `<p onclick="steal()">Hi</p><script>alert(1)</script><SCRIPT src=x>never closed<iframe src="https://evil.test"></iframe>`;
    expect(sanitizeEmailHtml(dirty)).toBe("<p>Hi</p>");
    const form = sanitizeEmailHtml(`<form action="https://evil.test"><input name="pw"><button>Sign in</button></form><a href="javascript:alert(1)">x</a><meta http-equiv="refresh" content="0;url=https://evil.test"><base href="https://evil.test/">`);
    expect(form).not.toMatch(/<form|<input|<button|<meta|<base|javascript:/i);
    const fine = `<table><tr><td style="color:red"><a href="https://shop.example/x">Shop</a><img src="https://shop.example/a.png"></td></tr></table>`;
    expect(sanitizeEmailHtml(fine)).toBe(fine);
  });

  it("finishes quickly on hostile input and applies a locked-down frame policy", () => {
    const t0 = performance.now();
    sanitizeEmailHtml("<script".repeat(50_000));
    expect(performance.now() - t0).toBeLessThan(500);
    expect(EMAIL_FRAME_CSP).toContain("default-src 'none'");
    expect(EMAIL_FRAME_CSP).toContain("form-action 'none'");
    expect(EMAIL_FRAME_CSP).not.toMatch(/script-src|unsafe-eval/);
  });
});

describe("Drive: access is checked when a file is opened, not when the link was made (warnings 9, 11, 12)", () => {
  const ITEM = "33333333-3333-4333-8333-333333333333";
  const LINK = "44444444-4444-4444-8444-444444444444";
  const get = (ticket: string) => (driveFileRoute as any).options.server.handlers.GET({ request: new Request(`https://app.test/api/public/drive-file?t=${encodeURIComponent(ticket)}`) }) as Promise<Response>;

  const BYTES = "0123456789";
  /** Stands in for private storage: answers only the server's own authenticated request. */
  const storageUp = () => {
    respond = (r) => {
      if (!r.url.includes("/storage/v1/object/authenticated/drive/")) return undefined;
      if (r.headers["apikey"] !== "service-test") return new Response("no", { status: 401 });
      const base = { "content-type": "application/pdf", etag: '"e1"', "last-modified": "Mon, 14 Dec 2026 00:00:00 GMT" };
      if (r.headers["if-none-match"] === '"e1"') return new Response(null, { status: 304, headers: base });
      const m = /^bytes=(\d+)-(\d*)$/.exec(r.headers["range"] ?? "");
      if (m) {
        const from = Number(m[1]), to = m[2] ? Number(m[2]) : BYTES.length - 1;
        if (from >= BYTES.length) return new Response(null, { status: 416, headers: { "content-range": `bytes */${BYTES.length}` } });
        return new Response(BYTES.slice(from, to + 1), { status: 206, headers: { ...base, "content-range": `bytes ${from}-${to}/${BYTES.length}`, "content-length": String(to - from + 1) } });
      }
      return new Response(BYTES, { status: 200, headers: { ...base, "content-length": String(BYTES.length) } });
    };
  };
  const req = (ticket: string, init?: RequestInit) => (driveFileRoute as any).options.server.handlers[init?.method === "HEAD" ? "HEAD" : "GET"]({ request: new Request(`https://app.test/api/public/drive-file?t=${encodeURIComponent(ticket)}`, init) }) as Promise<Response>;
  const storageCalls = () => calls("/storage/v1/object/authenticated/drive/");

  it("streams the file itself while access holds and never hands out a storage address", async () => {
    storageUp();
    state.ticketFile = { storage_path: `${USER_A}/${ITEM}`, name: "plan.pdf" };
    const res = await get(await signFileTicket({ k: "user", s: USER_B, i: ITEM }, 3600));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(BYTES);
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("cache-control")).toBe("private, no-store, no-transform");
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect(res.headers.get("content-length")).toBe("10");
    expect(res.headers.get("etag")).toBe('"e1"');
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toMatch(/^inline; filename="plan.pdf"/);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(state.signedFor).toHaveLength(0);
    expect(storageCalls()).toHaveLength(1);
    expect(state.ticketArgs[0]).toEqual({ _kind: "user", _subject: USER_B, _item: ITEM, _download: false });
    // Owner download ticket: same door, sent as a download.
    const dl = await get(await signFileTicket({ k: "user", s: USER_A, i: ITEM, d: 1 }, 3600));
    expect(dl.headers.get("content-disposition")).toMatch(/^attachment; filename="plan.pdf"/);
    expect(await dl.text()).toBe(BYTES);
  });

  it("serves ranges, resumes, conditional requests and HEAD, re-checking access each time", async () => {
    storageUp();
    state.ticketFile = { storage_path: `${USER_A}/${ITEM}`, name: "plan.pdf" };
    const ticket = await signFileTicket({ k: "link", s: LINK, i: ITEM }, 3600);
    const part = await req(ticket, { headers: { Range: "bytes=2-5" } });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe("bytes 2-5/10");
    expect(await part.text()).toBe("2345");
    const resume = await req(ticket, { headers: { Range: "bytes=6-" } });
    expect(await resume.text()).toBe("6789");
    expect((await req(ticket, { headers: { Range: "bytes=50-" } })).status).toBe(416);
    expect((await req(ticket, { headers: { "If-None-Match": '"e1"' } })).status).toBe(304);
    const head = await req(ticket, { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.headers.get("content-length")).toBe("10");
    expect(await head.text()).toBe("");
    // A hostile or multi-part range header is not forwarded.
    const odd = await req(ticket, { headers: { Range: "bytes=0-1,4-5" } });
    expect(odd.status).toBe(200);
    expect(state.ticketArgs).toHaveLength(6);
  });

  it("refuses every new request, range requests included, the moment the share, link or key is gone", async () => {
    storageUp();
    const ticket = await signFileTicket({ k: "user", s: USER_B, i: ITEM }, 3600);
    state.ticketFile = { storage_path: `${USER_A}/${ITEM}`, name: "plan.pdf" };
    expect((await get(ticket)).status).toBe(200);
    state.ticketFile = null; // the owner removed the share, revoked the link or the link expired
    for (const init of [undefined, { headers: { Range: "bytes=2-5" } }, { headers: { "If-None-Match": '"e1"' } }, { method: "HEAD" }] as (RequestInit | undefined)[]) {
      const res = await req(ticket, init);
      expect(res.status).toBe(404);
      expect(res.headers.get("location")).toBeNull();
      expect(await res.text()).not.toContain(BYTES);
    }
    expect(storageCalls()).toHaveLength(1); // storage is never asked once access is gone
    expect(state.signedFor).toHaveLength(0);
  });

  it("cuts off a transfer already running when access ends, and fails closed if the check can't be made", async () => {
    const source = () => new ReadableStream<Uint8Array>({ start(c) { for (const x of ["a", "b", "c", "d"]) c.enqueue(new TextEncoder().encode(x)); c.close(); } });
    const drain = async (stream: ReadableStream<Uint8Array>) => {
      const reader = stream.getReader(); let out = "";
      try { for (;;) { const { done, value } = await reader.read(); if (done) return { out, cut: false }; out += new TextDecoder().decode(value); } } catch { return { out, cut: true }; }
    };
    let clock = 0; const tick = () => (clock += 6_000);
    let answers = [true, false];
    expect(await drain(guardStream(source(), async () => answers.shift() ?? false, 10_000, tick))).toEqual({ out: "abc", cut: true });
    clock = 0;
    expect(await drain(guardStream(source(), async () => { throw new Error("db down"); }, 10_000, tick))).toEqual({ out: "a", cut: true });
    clock = 0; answers = [true, true, true];
    expect(await drain(guardStream(source(), async () => answers.shift() ?? false, 10_000, tick))).toEqual({ out: "abcd", cut: false });
  });

  it("never lets file content run on the app's own address, and hides storage errors", async () => {
    expect(safeContentType("text/html; charset=x")).toBe("text/html; charset=utf-8");
    expect(safeContentType("bogus")).toBe("application/octet-stream");
    expect(safeRange("bytes=0-99")).toBe("bytes=0-99");
    for (const bad of ["bytes=-", "items=0-1", "bytes=0-1,2-3", "bytes=1-2\r\nX: y", null]) expect(safeRange(bad)).toBeNull();
    expect(contentDisposition("attachment", 'a"b\r\nX: y.txt')).not.toMatch(/[\r\n]|"b/);
    state.ticketFile = { storage_path: `${USER_A}/${ITEM}`, name: "page.html" };
    respond = (r) => (r.url.includes("/storage/v1/") ? new Response("<script>1</script>", { headers: { "content-type": "text/html" } }) : undefined);
    const html = await get(await signFileTicket({ k: "user", s: USER_A, i: ITEM }, 3600));
    expect(html.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(html.headers.get("content-security-policy")).toMatch(/default-src 'none'.*sandbox/);
    respond = (r) => (r.url.includes("/storage/v1/") ? new Response('{"message":"secret detail"}', { status: 500 }) : undefined);
    const failed = await get(await signFileTicket({ k: "user", s: USER_A, i: ITEM }, 3600));
    expect(failed.status).toBe(404);
    expect(await failed.text()).not.toMatch(/secret detail/);
  });

  it("rejects forged, altered, expired and foreign tickets", async () => {
    state.ticketFile = { storage_path: `${USER_A}/${ITEM}`, name: "plan.pdf" };
    const good = await signFileTicket({ k: "user", s: USER_B, i: ITEM }, 3600);
    const [body, sig] = good.split(".") as [string, string];
    const forgedBody = btoa(JSON.stringify({ k: "user", s: USER_A, i: ITEM, e: 9999999999 })).replace(/=+$/, "");
    for (const bad of ["", "x", `${forgedBody}.${sig}`, `${body}.${sig.slice(0, -2)}AA`, `${body}.`, "a".repeat(700)]) {
      expect((await get(bad)).status).toBe(404);
    }
    expect((await get(await signFileTicket({ k: "user", s: USER_B, i: ITEM }, -1))).status).toBe(404);
    process.env["DRIVE_LINK_SECRET"] = "u".repeat(64);
    expect(await readFileTicket(good)).toBeNull();
    delete process.env["DRIVE_LINK_SECRET"];
    expect((await get(good)).status).toBe(503);
    expect(state.signedFor).toHaveLength(0);
  });

  it("gives signed-in users a ticket only for files they can see", async () => {
    state.tables["drive_items"] = [{ id: ITEM, owner_id: USER_A, kind: "file", name: "plan.pdf", storage_path: `${USER_A}/${ITEM}` }];
    expect(String((await call(getFileUrl, { itemId: ITEM })).error)).toMatch(/Unauthorized/);
    expect(String((await call(getFileUrl, { itemId: ITEM }, { session: "b.b.b" })).error)).toMatch(/File not found/);
    const own = (await call(getFileUrl, { itemId: ITEM }, { session: "a.a.a" })).result;
    expect(own.path).toMatch(/^\/api\/public\/drive-file\?t=/);
    const t = await readFileTicket(decodeURIComponent(own.path.split("t=")[1]));
    expect(t).toMatchObject({ k: "user", s: USER_A, i: ITEM });
    expect((await call(getFileUrl, { itemId: ITEM, userId: USER_A }, { session: "b.b.b" })).error).toBeTruthy();
  });

  it("hands public-link visitors tickets tied to that link, never storage addresses, and offers no way to change or delete", async () => {
    const token = "c".repeat(48);
    state.tables["drive_links"] = [{ id: LINK, item_id: ITEM, owner_id: USER_A, token_hash: sha256(token), password_hash: null, expires_at: null, allow_download: false, revoked_at: null }];
    state.tables["drive_items"] = [{ id: ITEM, owner_id: USER_A, parent_id: null, kind: "file", name: "plan.pdf", storage_path: `${USER_A}/${ITEM}`, trashed_at: null }];
    const out = (await call(openPublicLink, { token })).result;
    expect(out.status).toBe("ok");
    expect(out.item.download).toBeNull();
    expect(JSON.stringify(out)).not.toMatch(/storage\.test|storage_path|owner_id/);
    expect(await readFileTicket(decodeURIComponent(out.item.view.split("t=")[1]))).toMatchObject({ k: "link", s: LINK, i: ITEM });
    expect(state.signedFor).toHaveLength(0);
    // The link door accepts nothing but a token, a password and a folder to look in.
    expect((await call(openPublicLink, { token, delete: true })).result.status).toBe("ok");
    expect(state.tables["drive_items"]).toHaveLength(1);
    state.tables["drive_links"]![0]!["revoked_at"] = new Date().toISOString();
    expect((await call(openPublicLink, { token })).result).toEqual({ status: "gone" });
  });

  it("ties an access-key download link to the key that asked for it", async () => {
    const KEY = "55555555-5555-4555-8555-555555555555";
    const tool = driveTools.find((t) => t.name === "get_file_link")!;
    const db = { from: (table: string) => fake.builder(table, null) };
    state.tables["drive_items"] = [{ id: ITEM, owner_id: USER_A, kind: "file", name: "plan.pdf", storage_path: `${USER_A}/${ITEM}`, trashed_at: null }];
    const out = (await tool.run(db, { ownerId: USER_A, scopes: ["full"], keyId: KEY, keyName: "k" }, { id: ITEM })) as { url: string; expires_in_seconds: number };
    expect(out.url).not.toMatch(/storage\.test/);
    const t = await readFileTicket(decodeURIComponent(out.url.split("t=")[1]!));
    expect(t).toMatchObject({ k: "key", s: KEY, i: ITEM, d: 1 });
    expect(t!.e - Math.floor(Date.now() / 1000)).toBeLessThanOrEqual(300);
  });
});

describe("Admin status: answered only about the caller, from the verified session (follow-up 4)", () => {
  it("tells a signed-in admin and a signed-in non-admin only about themselves", async () => {
    state.admins.add(USER_A);
    expect((await call(isAdmin, undefined, { session: "a.a.a" })).result).toEqual({ admin: true });
    expect((await call(isAdmin, undefined, { session: "b.b.b" })).result).toEqual({ admin: false });
  });

  it("gives signed-out and forged-session callers the same refusal, with nothing about any account", async () => {
    state.admins.add(USER_A);
    const out = await call(isAdmin, undefined);
    const forged = await call(isAdmin, undefined, { session: "x.y.z" });
    expect(out.result).toBeUndefined();
    expect(forged.result).toBeUndefined();
    expect(String(out.error)).toMatch(/Unauthorized/);
    expect(String(forged.error)).toMatch(/Unauthorized/);
  });

  it("ignores a user ID or email supplied by the caller: a non-admin can't ask about an admin, a non-admin or an unknown account", async () => {
    state.admins.add(USER_A);
    const UNKNOWN = "99999999-9999-4999-8999-999999999999";
    const answers = [];
    for (const data of [{ userId: USER_A }, { _user_id: USER_A, _role: "admin" }, { email: "admin@mine.test" }, { userId: USER_B }, { userId: UNKNOWN }]) {
      answers.push(JSON.stringify((await call(isAdmin, data, { session: "b.b.b" })).result));
    }
    expect(new Set(answers)).toEqual(new Set(['{"admin":false}']));
  });

  it("keeps the user list, which shows who is an admin, for admins only", async () => {
    state.admins.add(USER_A);
    expect(String((await call(adminListUsers, undefined, { session: "b.b.b" })).error)).toMatch(/Forbidden/);
    expect(String((await call(adminListUsers, undefined)).error)).toMatch(/Unauthorized/);
  });

  it("never mentions admin status in the public sign-in answer, whatever the account", async () => {
    state.admins.add(USER_A);
    state.tables["mailboxes"] = [{ id: "m1", owner_id: USER_A, address: "boss@mine.test" }, { id: "m2", owner_id: USER_B, address: "staff@mine.test" }];
    const seen = [];
    for (const [i, email] of ["boss@mine.test", "staff@mine.test", "nobody@mine.test"].entries()) {
      seen.push(JSON.stringify((await call(signInWithAddress, { email, password: "wrong-password" }, { ip: `203.0.113.${i + 1}` })).result));
    }
    expect(new Set(seen)).toEqual(new Set(['{"ok":false}']));
  });
});

describe("Sign-in and booking: public attempts are counted", () => {
  beforeEach(() => { state.tables["mailboxes"] = [{ id: "m", owner_id: USER_A, address: "c@mine.test" }]; });

  it("stops password guessing from one device, without letting a stranger lock an address out", async () => {
    const attempt = (ip: string, email = "c@mine.test") => call(signInWithAddress, { email, password: "guess" }, { ip });
    for (let i = 0; i < 10; i++) expect((await attempt("203.0.113.30")).result).toEqual({ ok: false });
    expect(state.passwordChecks).toBe(10);
    expect((await attempt("203.0.113.30")).result).toEqual({ ok: false });
    expect((await attempt("203.0.113.30", "nobody@mine.test")).result).toEqual({ ok: false });
    // Someone else using up their own allowance on this address doesn't close it for its holder:
    // a different device still reaches the password check.
    expect((await attempt("203.0.113.31")).result).toEqual({ ok: false });
    expect(state.passwordChecks).toBe(11);
    expect([...state.quota.keys()].every((k) => k.startsWith("signin:"))).toBe(true);
    expect(state.quota.size).toBe(4); // two devices x two time windows, nothing keyed by the address
    state.quotaError = true;
    expect((await attempt("203.0.113.40", "other@mine.test")).result).toEqual({ ok: false });
    expect(state.passwordChecks).toBe(11);
  });

  it("refuses booking requests past the limit before anything is booked or emailed", async () => {
    state.quota.set(`booking:${await quotaKey("ip:203.0.113.50")}:3600`, PUBLIC_LIMITS.booking.perCaller[0].limit);
    const out = await call(createBooking, { slug: "cody", type: "intro", start: new Date(Date.now() + 86400_000).toISOString(), name: "Pat", email: "pat@example.test", timeZone: "America/Chicago", answers: {} }, { ip: "203.0.113.50" });
    expect(String(out.error)).toMatch(/Too many booking attempts/);
    expect(sent).toHaveLength(0);
    expect(state.tables["bookings"] ?? []).toHaveLength(0);
  });

  it("never refuses a booking because of the typed guest address; past its count only the email to it is skipped", async () => {
    const key = await quotaKey("guest:pat@example.test");
    // Someone has already used up the allowance for Pat's address.
    for (const rule of PUBLIC_LIMITS.bookingGuestMail.perCaller) state.quota.set(`booking_guest_mail:${key}:${rule.windowSec}`, rule.limit);
    const out = await call(createBooking, { slug: "cody", type: "intro", start: new Date(Date.now() + 86400_000).toISOString(), name: "Pat", email: "Pat@Example.test", timeZone: "America/Chicago", answers: {} }, { ip: "203.0.113.60" });
    // Pat gets past the limits and on to the booking page lookup (there is no such page in this test).
    expect(String(out.error)).toMatch(/isn't available/);
    expect(String(out.error)).not.toMatch(/Too many/);
    // The address count answers only whether an email may still go to that address.
    expect(await withinNamedQuota("booking_guest_mail", "guest:pat@example.test", PUBLIC_LIMITS.bookingGuestMail)).toBe(false);
    expect(await withinNamedQuota("booking_guest_mail", "guest:someone-else@example.test", PUBLIC_LIMITS.bookingGuestMail)).toBe(true);
    state.quotaError = true;
    expect(await withinNamedQuota("booking_guest_mail", "guest:new@example.test", PUBLIC_LIMITS.bookingGuestMail)).toBe(false);
  });
});

describe("Meeting recordings: only the host starts them, within limits (third pass 1)", () => {
  const CODE = "abc-defg-hij";
  beforeEach(() => {
    state.tables["meetings"] = [{ id: "meet-1", owner_id: USER_A, code: CODE, title: "Sync" }];
    state.tables["meeting_recordings"] = [];
    state.tables["drive_items"] = [];
  });
  const egressStarts = () => calls("StartRoomCompositeEgress").length;

  it("refuses signed-out callers, other accounts and malformed input before the recorder is reached", async () => {
    expect(String((await call(startRecording, { code: CODE })).error)).toMatch(/Unauthorized/);
    expect(String((await call(startRecording, { code: CODE }, { session: "forged.token.x" })).error)).toMatch(/Unauthorized/);
    expect(String((await call(startRecording, { code: CODE }, { session: "b.b.b" })).error)).toMatch(/Only the meeting owner/);
    expect((await call(startRecording, { code: "../x" }, { session: "a.a.a" })).error).toBeTruthy();
    expect((await call(startRecording, { code: CODE, owner_id: USER_B }, { session: "a.a.a" })).error).toBeTruthy();
    expect(String((await call(stopRecording, { code: CODE }, { session: "b.b.b" })).error)).toMatch(/Only the meeting owner/);
    expect(egressStarts()).toBe(0);
    expect(state.tables["meeting_recordings"]).toHaveLength(0);
  });

  it("lets the host record, one recording per meeting at a time", async () => {
    expect((await call(startRecording, { code: CODE }, { session: "a.a.a" })).result).toEqual({ ok: true });
    expect(state.tables["meeting_recordings"]![0]).toMatchObject({ owner_id: USER_A, meeting_id: "meet-1", status: "active" });
    expect(String((await call(startRecording, { code: CODE }, { session: "a.a.a" })).error)).toMatch(/already being recorded/);
    expect(egressStarts()).toBe(1);
    expect((await call(stopRecording, { code: CODE }, { session: "a.a.a" })).result).toEqual({ ok: true });
    expect(state.tables["meeting_recordings"]![0]!["status"]).toBe("stopped");
  });

  it("never re-opens a recording whose file already arrived when the host presses stop late", async () => {
    await call(startRecording, { code: CODE }, { session: "a.a.a" });
    respond = (s) => {
      if (s.url.includes("StopEgress")) state.tables["meeting_recordings"]![0]!["status"] = "copied"; // the file landed while stopping
      return undefined;
    };
    await call(stopRecording, { code: CODE }, { session: "a.a.a" });
    expect(state.tables["meeting_recordings"]![0]!["status"]).toBe("copied");
  });

  it("counts starts per account and refuses past the limit or when the count can't be made", async () => {
    for (let i = 0; i < RECORDING_LIMITS.startsPerMinute; i++) {
      expect((await call(startRecording, { code: CODE }, { session: "a.a.a" })).result).toEqual({ ok: true });
      state.tables["meeting_recordings"]!.forEach((r) => { r["status"] = "copied"; });
    }
    expect(String((await call(startRecording, { code: CODE }, { session: "a.a.a" })).error)).toMatch(/lot of recordings/);
    state.userQuota.clear();
    state.quotaError = true;
    expect(String((await call(startRecording, { code: CODE }, { session: "a.a.a" })).error)).toMatch(/isn't available/);
    expect(egressStarts()).toBe(RECORDING_LIMITS.startsPerMinute);
  });

  it("refuses a new recording once the account's recorded video reaches the storage limit", async () => {
    state.tables["meeting_recordings"] = [{ id: "r1", owner_id: USER_A, meeting_id: "meet-0", status: "copied", drive_item_id: "d1" }];
    state.tables["drive_items"] = [{ id: "d1", owner_id: USER_A, size: RECORDING_LIMITS.maxStoredBytes }];
    expect(String((await call(startRecording, { code: CODE }, { session: "a.a.a" })).error)).toMatch(/storage limit/);
    expect(egressStarts()).toBe(0);
  });

  it("stops a recording that has run past the time limit before starting another", async () => {
    const old = new Date(Date.now() - (RECORDING_LIMITS.maxSeconds + 60) * 1000).toISOString();
    state.tables["meeting_recordings"] = [{ id: "r-old", owner_id: USER_A, meeting_id: "meet-1", status: "active", egress_id: "EG_old", started_at: old }];
    expect((await call(startRecording, { code: CODE }, { session: "a.a.a" })).result).toEqual({ ok: true });
    expect(calls("StopEgress")[0]!.body).toEqual({ egress_id: "EG_old" });
    expect(state.tables["meeting_recordings"]!.find((r) => r["id"] === "r-old")!["status"]).toBe("stopped");
  });

  it("bounds what a host can add to a transcript in one call", async () => {
    const seg = { speaker: "Pat", text: "hello" };
    expect((await call(appendCaptions, { code: CODE, segments: [seg] }, { session: "a.a.a" })).result).toEqual({ ok: true });
    expect((await call(appendCaptions, { code: CODE, segments: [{ speaker: "Pat", text: "x".repeat(2001) }] }, { session: "a.a.a" })).error).toBeTruthy();
    expect((await call(appendCaptions, { code: CODE, segments: Array(201).fill(seg) }, { session: "a.a.a" })).error).toBeTruthy();
    expect(String((await call(appendCaptions, { code: CODE, segments: [seg] }, { session: "b.b.b" })).error)).toMatch(/Not allowed/);
    expect(state.tables["meeting_transcripts"]![0]!["segments"]).toHaveLength(1);
  });
});

describe("Drive sharing: the recipient is found by a literal sign-in address, and lookups are counted (third pass extras)", () => {
  const ITEM = "33333333-3333-4333-8333-333333333333";
  beforeEach(() => {
    state.tables["drive_items"] = [{ id: ITEM, owner_id: USER_A, kind: "file", name: "plan.pdf" }];
    state.tables["profiles"] = [{ id: USER_B, email: "pat_smith@shop.test" }, { id: "44444444-4444-4444-8444-444444444444", email: "patXsmith@shop.test" }];
    state.tables["drive_shares"] = [];
  });

  it("shares with the exact address only: pattern characters in an address match nothing else", async () => {
    state.tables["profiles"]!.reverse(); // the look-alike comes first
    expect((await call(shareItem, { itemId: ITEM, email: "Pat_Smith@shop.test", role: "viewer" }, { session: "a.a.a" })).result).toEqual({ ok: true });
    expect(state.tables["drive_shares"]![0]).toMatchObject({ user_id: USER_B, owner_id: USER_A, role: "viewer" });
  });

  it("only the owner can share, and a view-only person can't share onward", async () => {
    state.tables["drive_items"]![0]!["shared_with"] = [USER_B];
    expect(String((await call(shareItem, { itemId: ITEM, email: "pat_smith@shop.test", role: "editor" }, { session: "b.b.b" })).error)).toMatch(/Only the owner/);
    expect(String((await call(shareItem, { itemId: ITEM, email: "pat_smith@shop.test", role: "editor" })).error)).toMatch(/Unauthorized/);
    expect(state.tables["drive_shares"]).toHaveLength(0);
  });

  it("stops bulk address checking by one account", async () => {
    for (let i = 0; i < 10; i++) expect(String((await call(shareItem, { itemId: ITEM, email: `guess${i}@shop.test`, role: "viewer" }, { session: "a.a.a" })).error)).toMatch(/No 3ʙɪ account/);
    expect(String((await call(shareItem, { itemId: ITEM, email: "pat_smith@shop.test", role: "viewer" }, { session: "a.a.a" })).error)).toMatch(/sharing very quickly/);
    expect(state.tables["drive_shares"]).toHaveLength(0);
  });
});

describe("Fourth pass: a domain someone added but never proved can't be kept from its owner", () => {
  const OLD = "dddddddd-dddd-4ddd-8ddd-dddddddddd01";
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
  /** USER_A added victim.test and never proved it. */
  function squat(o: { age?: number; verified?: boolean } = {}) {
    state.tables["domains"] = [{ id: OLD, owner_id: USER_A, name: "victim.test", status: "pending", provider_id: "prov_old" }];
    state.tables["mail_domain_registry"] = [{ name: "victim.test", owner_id: USER_A, provider_id: "prov_old", status: "pending", domain_id: OLD, verified_at: o.verified ? ago(1000) : null, created_at: ago(o.age ?? CLAIM.holdMs + 60_000) }];
    state.tables["mailboxes"] = [{ id: "box-old", owner_id: USER_A, domain_id: OLD, address: "ceo@victim.test" }];
    state.tables["mailbox_aliases"] = [];
    state.tables["emails"] = [];
    state.tables["profiles"] = [{ id: USER_A, owner_id: USER_A, default_mailbox_id: "box-old" }];
  }
  /** The mail provider: one record per id, fresh ids for new domains. */
  function provider(oldStatus: string | null = "pending", o: { down?: boolean } = {}) {
    let created = 0;
    respond = (s) => {
      if (!s.url.includes("/resend/domains")) return undefined;
      if (o.down) return new Response("boom", { status: 500 });
      const id = s.url.split("/domains/")[1]?.split("/")[0];
      if (s.method === "POST" && !id) return new Response(JSON.stringify({ id: `prov_new_${++created}`, name: s.body.name, status: "pending", records: [] }));
      if (!id) return new Response(JSON.stringify({ data: [] }));
      if (s.method === "DELETE") return new Response(JSON.stringify({ deleted: true }));
      if (id === "prov_old") return oldStatus === null ? new Response(JSON.stringify({ message: "not found" }), { status: 404 }) : new Response(JSON.stringify({ id, name: "victim.test", status: oldStatus, records: [] }));
      return new Response(JSON.stringify({ id, name: "victim.test", status: "pending", records: [] }));
    };
  }
  const record = () => state.tables["mail_domain_registry"]!.find((r) => r["name"] === "victim.test");
  const add = (session = "b.b.b", name = "victim.test") => call(addDomain, { name }, { session });

  it("still refuses a domain another account has proven, and touches nothing", async () => {
    squat({ verified: true });
    provider("verified");
    expect(String((await add()).error)).toMatch(/belongs to another account/);
    expect(sent).toHaveLength(0);
    expect(record()!["owner_id"]).toBe(USER_A);
    expect(state.tables["domains"]).toHaveLength(1);
  });

  it("holds a fresh unproven claim for a day, so its claimant has time to publish records", async () => {
    squat({ age: CLAIM.holdMs - 60_000 });
    provider();
    expect(String((await add()).error)).toMatch(/less than a day ago/);
    expect(calls("/resend/domains", "DELETE")).toHaveLength(0);
    expect(calls("/resend/domains", "POST")).toHaveLength(0);
    expect(record()!["owner_id"]).toBe(USER_A);
  });

  it("releases an unproven claim after the hold: the owner gets a fresh provider record and the claimant's rows are gone", async () => {
    squat();
    provider();
    const out = await add();
    expect(out.error).toBeUndefined();
    expect(calls("/resend/domains/prov_old", "DELETE")).toHaveLength(1);
    expect(calls("/resend/domains", "POST").map((s) => s.body.name)).toEqual(["victim.test"]);
    expect(record()).toMatchObject({ owner_id: USER_B, provider_id: "prov_new_1" });
    expect(state.tables["domains"]!.map((d) => d["owner_id"])).toEqual([USER_B]);
    expect(state.tables["profiles"]![0]!["default_mailbox_id"]).toBeNull();
  });

  it("keeps the domain with its claimant when the provider shows it has been proven since the last check", async () => {
    squat();
    provider("verified");
    expect(String((await add()).error)).toMatch(/belongs to another account/);
    expect(calls("/resend/domains", "DELETE")).toHaveLength(0);
    expect(record()!["verified_at"]).toBeTruthy();
    expect(record()!["owner_id"]).toBe(USER_A);
  });

  it("changes nothing when the provider can't be asked", async () => {
    squat();
    provider("pending", { down: true });
    expect(String((await add()).error)).toMatch(/Couldn't check that domain/);
    expect(record()!["owner_id"]).toBe(USER_A);
    expect(state.tables["domains"]).toHaveLength(1);
  });

  it("marks a claim proven the first time its records check out, and keeps the record when a proven domain is removed", async () => {
    squat({ age: 1000 });
    provider("verified");
    expect((await call(verifyDomain, { id: OLD }, { session: "a.a.a" })).error).toBeUndefined();
    const first = record()!["verified_at"];
    expect(first).toBeTruthy();
    expect((await call(deleteDomain, { id: OLD }, { session: "a.a.a" })).error).toBeUndefined();
    expect(record()).toMatchObject({ owner_id: USER_A, domain_id: null, verified_at: first });
    expect(calls("/resend/domains", "DELETE")).toHaveLength(0);
    // Nobody else can pick the proven name up afterwards.
    expect(String((await add()).error)).toMatch(/belongs to another account/);
  });

  it("frees the name completely when an unproven domain is removed by its claimant", async () => {
    squat({ age: 1000 });
    provider();
    expect((await call(deleteDomain, { id: OLD }, { session: "a.a.a" })).error).toBeUndefined();
    expect(record()).toBeUndefined();
    expect(calls("/resend/domains/prov_old", "DELETE")).toHaveLength(1);
    expect((await add()).error).toBeUndefined();
    expect(record()!["owner_id"]).toBe(USER_B);
  });

  it("limits how many unproven names one account holds and how often it re-claims the same name", async () => {
    provider();
    state.tables["domains"] = [];
    state.tables["mail_domain_registry"] = [];
    for (let i = 0; i < CLAIM.pendingMax; i++) expect((await add("a.a.a", `squat-${i}.test`)).error).toBeUndefined();
    const posts = calls("/resend/domains", "POST").length;
    state.userQuota.clear(); // the per-minute request limit is not what is being tested here
    expect(String((await add("a.a.a", "one-more.test")).error)).toMatch(/waiting for their DNS records/);
    expect(calls("/resend/domains", "POST")).toHaveLength(posts);
    expect(state.tables["domains"]!.some((d) => d["name"] === "one-more.test")).toBe(false);

    // Re-adding one name over and over can't renew a hold on it.
    state.tables["domains"] = [];
    state.tables["mail_domain_registry"] = [];
    const limit = PUBLIC_LIMITS.domainClaim.perCaller[0].limit;
    for (let i = 0; i < limit; i++) {
      state.userQuota.clear();
      expect((await add("a.a.a")).error).toBeUndefined();
      const id = state.tables["domains"]![0]!["id"];
      expect((await call(deleteDomain, { id }, { session: "a.a.a" })).error).toBeUndefined();
    }
    state.userQuota.clear();
    expect(String((await add("a.a.a")).error)).toMatch(/several times recently/);
    // The name is still free for someone else.
    expect((await add("b.b.b")).error).toBeUndefined();
  });

  it("refuses signed-out callers before anything is looked up", async () => {
    squat();
    expect(String((await call(addDomain, { name: "victim.test" })).error)).toMatch(/Unauthorized/);
    expect(sent).toHaveLength(0);
  });
});

describe("Fourth pass: an unsubscribe page is only offered on the sender's own site", () => {
  const E = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  const seed = (header: string, extra: Record<string, unknown> = {}) => {
    state.tables["emails"] = [{ id: E, owner_id: USER_A, folder: "inbox", from_address: "news@shop.example", list_id: null, list_unsubscribe: header, list_unsubscribe_post: false, unsubscribed_at: null, ...extra }];
  };

  it("tells the sender's site from any other", () => {
    const u = (s: string) => new URL(s);
    expect(onSendersSite(u("https://shop.example/u"), "news@shop.example")).toBe(true);
    expect(onSendersSite(u("https://unsubscribe.shop.example/u"), "news@mail.shop.example")).toBe(true);
    expect(onSendersSite(u("https://shop.co.uk/u"), "news@mail.shop.co.uk")).toBe(true);
    for (const other of ["https://login-shop.example/u", "https://shop.example.evil.test/u", "https://evil.test/shop.example", "https://other.co.uk/u"]) {
      expect(onSendersSite(u(other), other.includes("co.uk") ? "news@shop.co.uk" : "news@shop.example")).toBe(false);
    }
    for (const from of [null, "", "no-at-sign", "news@", "news@localhost"]) expect(onSendersSite(u("https://shop.example/u"), from)).toBe(false);
  });

  it("offers no page on an unrelated site, and still allows the unseen one-click request", () => {
    const off = { list_unsubscribe: "<https://account-check.example/login>", from_address: "news@shop.example" };
    expect(planUnsubscribe({ ...off, list_unsubscribe_post: false })).toEqual({ oneClick: null, link: null });
    expect(planUnsubscribe({ ...off, list_unsubscribe_post: true })).toEqual({ oneClick: "https://account-check.example/login", link: null });
    expect(planUnsubscribe({ list_unsubscribe: "<https://shop.example/u>", list_unsubscribe_post: false })).toEqual({ oneClick: null, link: null });
  });

  it("returns no address to open when the header points somewhere else", async () => {
    seed("<https://account-check.example/login>");
    const out = await call(unsubscribe, { emailId: E }, { session: "a.a.a" });
    expect(String(out.error)).toMatch(/Use the link inside the email/);
    expect(sent).toHaveLength(0);
    expect(state.tables["emails"]![0]!["unsubscribed_at"]).toBeNull();
  });

  it("returns the sender's own page, and never acts on spam", async () => {
    seed("<https://shop.example/u?id=1>");
    expect((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).result).toEqual({ method: "link", url: "https://shop.example/u?id=1" });
    seed("<https://shop.example/u?id=1>", { folder: "spam", list_unsubscribe_post: true });
    expect(String((await call(unsubscribe, { emailId: E }, { session: "a.a.a" })).error)).toMatch(/doesn't offer an unsubscribe option/);
    expect(sent).toHaveLength(0);
  });
});

describe("Fourth pass: a guest the host removed is dropped again if they come back on an old pass", () => {
  const CODE = "abc-defg-hij";
  const SLUG = `cody-${"ab12".repeat(8)}`;
  const GONE = "99999999-9999-4999-8999-999999999999";
  const STAYS = "88888888-8888-4888-8888-888888888888";
  beforeEach(() => {
    state.tables["meetings"] = [{ id: "meet-1", owner_id: USER_A, code: CODE, title: "Sync" }];
    state.tables["personal_rooms"] = [{ id: "room-1", owner_id: USER_A, slug: SLUG, title: "Room", waiting_room: true }];
    state.tables["meeting_participants"] = [
      { id: "p1", meeting_id: "meet-1", identity: GONE, name: "Removed", role: "guest", status: "denied" },
      { id: "p2", meeting_id: "meet-1", identity: STAYS, name: "Guest", role: "guest", status: "admitted" },
      { id: "p3", meeting_id: "room-1", identity: GONE, name: "Removed", role: "guest", status: "denied" },
    ];
  });
  const hook = (event: Record<string, unknown>, o: { sign?: boolean } = {}) => {
    const body = JSON.stringify(event);
    const sig = createHmac("sha256", "test").update(body).digest("base64");
    return (livekitRoute as any).options.server.handlers.POST({
      request: new Request("https://app.test/api/public/livekit-webhook", { method: "POST", body, headers: o.sign === false ? {} : { Authorization: `test:${sig}` } }),
    }) as Promise<Response>;
  };
  const drops = () => calls("Room/RemoveParticipant").map((s) => s.body);

  it("knows a closed seat from an open one, in meetings and personal rooms", async () => {
    const db = { from: (t: string) => fake.builder(t, null) } as never;
    expect(await seatClosed(db, CODE, GONE)).toBe(true);
    expect(await seatClosed(db, SLUG, GONE)).toBe(true);
    expect(await seatClosed(db, CODE, STAYS)).toBe(false);
    expect(await seatClosed(db, "no-such-room", GONE)).toBe(false);
  });

  it("drops the removed guest the moment the room reports them joining", async () => {
    expect((await hook({ event: "participant_joined", room: { name: CODE }, participant: { identity: GONE } })).status).toBe(200);
    expect(drops()).toEqual([{ room: CODE, identity: GONE }]);
    await hook({ event: "participant_joined", room: { name: SLUG }, participant: { identity: GONE } });
    expect(drops()).toHaveLength(2);
  });

  it("leaves admitted guests and the host alone", async () => {
    await hook({ event: "participant_joined", room: { name: CODE }, participant: { identity: STAYS } });
    await hook({ event: "participant_joined", room: { name: CODE }, participant: { identity: USER_A } });
    expect(drops()).toHaveLength(0);
  });

  it("keeps a closed seat closed when the removed guest's departure is reported", async () => {
    await hook({ event: "participant_left", room: { name: CODE }, participant: { identity: GONE } });
    await hook({ event: "participant_left", room: { name: CODE }, participant: { identity: STAYS } });
    const seat = (id: string) => state.tables["meeting_participants"]!.find((p) => p["id"] === id)!["status"];
    expect(seat("p1")).toBe("denied");
    expect(seat("p2")).toBe("left");
  });

  it("ignores an unsigned report", async () => {
    expect((await hook({ event: "participant_joined", room: { name: CODE }, participant: { identity: GONE } }, { sign: false })).status).toBe(401);
    expect(drops()).toHaveLength(0);
  });
});
