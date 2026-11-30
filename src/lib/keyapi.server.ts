import { authenticate, runTool, visibleTools } from "./mcp.server";

export const REST_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...REST_CORS, ...extra } });

const STATUS = { unknown: 404, forbidden: 403, invalid: 400, failed: 400 } as const;

/**
 * Plain web API over the same actions as the assistant endpoint.
 * GET on the base address lists what the key may do. POST on the base address runs the action named in the
 * JSON body ({"action":"list_files", ...arguments}); POST on /<action> runs it with the body as arguments.
 */
export async function handleRest(db: any, request: Request, action: string | null): Promise<Response> {
  const ctx = await authenticate(db, request.headers.get("authorization"));
  if (!ctx) return json({ error: "Missing or invalid access key. Send it as: Authorization: Bearer YOUR_KEY" }, 401, { "WWW-Authenticate": 'Bearer realm="3bi"' });
  if (action === null && request.method !== "POST") {
    return json({ full_access: ctx.scopes.includes("full"), actions: visibleTools(ctx).map((t) => ({ name: t.name, description: t.description, input: t.inputSchema })) });
  }
  const raw = await request.text();
  if (raw.length > 1_000_000) return json({ error: "Request body is too large." }, 413);
  let body: unknown = {};
  if (raw.trim()) {
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: "The request body must be JSON." }, 400);
    }
  }
  let name = action;
  let args = body;
  if (name === null) {
    const picked = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
    if (typeof picked["action"] !== "string" || !picked["action"]) return json({ error: 'Say which action to run, for example {"action":"whoami"}.' }, 400);
    const { action: chosen, ...rest } = picked;
    name = chosen as string;
    args = rest;
  }
  const out = await runTool(db, ctx, name, args);
  if (out.ok) return json(out.result);
  if (out.reason === "limited") return json({ error: out.message }, 429, { "Retry-After": String(out.retryAfter) });
  return json({ error: out.message }, STATUS[out.reason]);
}
