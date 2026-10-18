import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS, ...extra } });

export const Route = createFileRoute("/api/public/mcp")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () => json({ error: "Use POST (MCP Streamable HTTP). See https://3bi.io/integrations#mcp" }, 405, { Allow: "POST, OPTIONS" }),
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { authenticate, handleRpc } = await import("@/lib/mcp.server");
        const ctx = await authenticate(supabaseAdmin, request.headers.get("authorization"));
        if (!ctx) {
          return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Missing or invalid access key. Create one in 3ʙɪ Mail → Integrations." } }, 401, {
            "WWW-Authenticate": 'Bearer realm="3bi-mail"',
          });
        }
        let body: any;
        try {
          body = JSON.parse(await request.text());
        } catch {
          return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
        }
        const msgs = Array.isArray(body) ? body : [body];
        if (!msgs.length || msgs.length > 20 || msgs.some((m) => !m || m.jsonrpc !== "2.0" || typeof m.method !== "string")) {
          if (msgs.every((m) => m && m.jsonrpc === "2.0" && (m.result !== undefined || m.error !== undefined))) return new Response(null, { status: 202, headers: CORS });
          return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } }, 400);
        }
        const out = [];
        for (const m of msgs) {
          if (m.id === undefined || m.id === null) continue; // notifications
          out.push(await handleRpc(supabaseAdmin, ctx, m));
        }
        if (!out.length) return new Response(null, { status: 202, headers: CORS });
        return json(Array.isArray(body) ? out : out[0]);
      },
    },
  },
});
