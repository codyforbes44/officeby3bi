import { createFileRoute } from "@tanstack/react-router";

/**
 * Opens a Drive file from a signed ticket. The file is streamed through this route and no storage
 * address ever reaches the caller: access is re-checked in the database on every request (each
 * range or resume request included) and again during long transfers, so a removed share or a
 * revoked link or key stops working at once.
 */
const serve = async ({ request }: { request: Request }) => {
  const { serveDriveFile } = await import("@/lib/drive-stream.server");
  return serveDriveFile(request);
};

export const Route = createFileRoute("/api/public/drive-file")({
  staticData: { sitemap: false },
  server: { handlers: { GET: serve, HEAD: serve } },
});
