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
 * GET (action null) lists what the key may do; POST {action} runs one with a JSON body.
 */
export async function handleRest(db: any, request: Request, action: string | null): Promise<Response> {
  const ctx = await authenticate(db, request.headers.get("authorization"));
  if (!ctx) return json({ error: "Missing or invalid access key. Send it as: Authorization: Bearer YOUR_KEY" }, 401, { "WWW-Authenticate": 'Bearer realm="3bi"' });
  if (action === null) {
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
  const out = await runTool(db, ctx, action, body);
  return out.ok ? json(out.result) : json({ error: out.message }, STATUS[out.reason]);
}
