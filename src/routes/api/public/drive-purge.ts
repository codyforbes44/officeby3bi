import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "crypto";

// Daily: permanently delete Drive items that have been in Trash for 30+ days.
export const Route = createFileRoute("/api/public/drive-purge")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { admin } = await import("@/lib/drive.server");
        const db = await admin();
        const given = request.headers.get("x-job-token") ?? "";
        const { data: tok } = await db.from("internal_job_tokens").select("token").eq("name", "drive_purge").maybeSingle();
        const h = (s: string) => createHash("sha256").update(s).digest();
        if (!tok || !given || !timingSafeEqual(h(given), h(tok.token))) return new Response("Unauthorized", { status: 401 });
        const cutoff = new Date(Date.now() - 30 * 86400_000).toISOString();
        const { data: old } = await db.from("drive_items").select("id").lt("trashed_at", cutoff).limit(200);
        let purged = 0;
        for (const it of old ?? []) {
          const { data: rows } = await db.rpc("drive_subtree", { _root: it.id });
          const paths = (rows ?? []).map((r: any) => r.storage_path).filter(Boolean) as string[];
          for (let i = 0; i < paths.length; i += 100) await db.storage.from("drive").remove(paths.slice(i, i + 100));
          const { error } = await db.from("drive_items").delete().eq("id", it.id);
          if (!error) purged++;
        }
        return Response.json({ purged });
      },
    },
  },
});
