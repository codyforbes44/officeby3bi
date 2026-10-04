// Server-only helper for calling Resend through the Lovable connector gateway.
const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";

export async function resendFetch<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const resendKey = process.env["RESEND_API_KEY"];
  if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");
  if (!resendKey) throw new Error("Resend is not connected yet");
  const res = await fetch(`${GATEWAY_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": resendKey,
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Resend request failed [${res.status}] ${path}: ${text}`);
    let msg = text;
    try {
      msg = JSON.parse(text).message ?? text;
    } catch {
      /* ignore */
    }
    throw new Error(`Mail service error (${res.status}): ${msg}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export type ResendRecord = {
  record: string;
  name: string;
  type: string;
  value: string;
  ttl?: string;
  status?: string;
  priority?: number;
};

export type ResendDomain = {
  id: string;
  name: string;
  status: string;
  records?: ResendRecord[];
};
