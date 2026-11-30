import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { SCOPES } from "./keytools/types";

/** Creates a personal access key for the assistant endpoint and the web API. A full access key stores only the `full` scope. The raw key is returned once and only its hash is stored. */
export const createApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ name: z.string().trim().min(1).max(80), scopes: z.array(z.enum(SCOPES)).min(1).max(4) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { randomBytes, createHash } = await import("crypto");
    const raw = `3bi_${randomBytes(32).toString("base64url")}`;
    const hash = createHash("sha256").update(raw).digest("hex");
    const { count } = await context.supabase.from("api_keys").select("id", { count: "exact", head: true }).is("revoked_at", null);
    if ((count ?? 0) >= 20) throw new Error("You can have up to 20 active keys. Revoke one first.");
    // Insert via service client: clients may not write key hashes directly.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("api_keys").insert({
      owner_id: context.userId,
      name: data.name,
      prefix: raw.slice(0, 10),
      key_hash: hash,
      scopes: data.scopes.includes("full") ? ["full"] : [...new Set(data.scopes)],
    });
    if (error) throw new Error(error.message);
    return { key: raw };
  });

export const revokeApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
