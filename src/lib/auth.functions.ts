import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Sign in with any mail address you own (e.g. c@3bi.io) plus your account password.
 * Public: the owner's real login email is resolved server-side and never returned.
 */
export const signInWithAddress = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ email: z.string().trim().toLowerCase().email().max(320), password: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    // Password attempts are counted per caller only. A counter keyed by the typed address would let
    // anyone use up another person's allowance and lock them out; the sign-in service applies its own
    // per-account limits to the password check below. Every refusal looks the same as a wrong password.
    try {
      const { guardPublic, PUBLIC_LIMITS } = await import("./quota.server");
      await guardPublic("signin", PUBLIC_LIMITS.signin);
    } catch {
      return { ok: false as const };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: box } = await supabaseAdmin.from("mailboxes").select("owner_id").eq("address", data.email).maybeSingle();
    if (!box) return { ok: false as const };
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(box.owner_id);
    const loginEmail = u?.user?.email;
    if (!loginEmail || loginEmail.toLowerCase() === data.email) return { ok: false as const };

    const { createClient } = await import("@supabase/supabase-js");
    const anon = createClient(
      process.env["SUPABASE_URL"]!,
      (process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"])!,
      { auth: { persistSession: false, autoRefreshToken: false, storage: undefined } },
    );
    const { data: s, error } = await anon.auth.signInWithPassword({ email: loginEmail, password: data.password });
    if (error || !s.session) return { ok: false as const };
    return { ok: true as const, access_token: s.session.access_token, refresh_token: s.session.refresh_token };
  });
