export type AiProvider = "lovable" | "muse";

/** `maxOutputTokens` caps what one call can cost; used where the caller is not a signed-in user. */
export type AiOptions = { maxOutputTokens?: number };

export async function runAi(provider: AiProvider, prompt: string, opts: AiOptions = {}): Promise<string> {
  return provider === "muse" ? runMuse(prompt) : runLovable(prompt, opts);
}

async function runMuse(prompt: string): Promise<string> {
  const key = process.env["MUSE_API_KEY"];
  if (!key) throw new Error("Meta Muse isn't set up yet. Switch back to 3ʙɪ AI in AI settings.");
  const res = await fetch("https://api.meta.ai/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "muse-spark-1.3-contributor",
      input: [{ role: "user", content: [{ type: "input_text", text: prompt }] }],
      stream: false,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Muse request failed [${res.status}]: ${body}`);
    if (res.status === 401 || res.status === 403) throw new Error(`Meta Muse rejected the request (${res.status}). Check the Muse API key.`);
    if (res.status === 402) throw new Error("Meta Muse billing isn't set up on your Meta account yet. Add a payment method with Meta, or switch back to 3ʙɪ AI.");
    if (res.status === 429) throw new Error("Meta Muse is busy right now. Try again in a moment.");
    throw new Error(`Meta Muse request failed (${res.status}).`);
  }
  const j: any = await res.json();
  let text: string = typeof j.output_text === "string" ? j.output_text : "";
  if (!text && Array.isArray(j.output)) {
    for (const item of j.output) {
      for (const c of item?.content ?? []) {
        if (typeof c?.text === "string" && (c.type === "output_text" || c.type === "text")) text += c.text;
      }
    }
  }
  if (!text.trim()) throw new Error("Meta Muse didn't return an answer for this email.");
  return text.trim();
}

async function runLovable(prompt: string, opts: AiOptions = {}): Promise<string> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI is not configured");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: {
      "Lovable-API-Key": key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      input: prompt,
      reasoning: { effort: "low" },
      store: false,
      stream: true,
      ...(opts.maxOutputTokens ? { max_output_tokens: opts.maxOutputTokens } : {}),
    }),
  });
  if (res.status === 429) throw new Error("AI is busy right now. Try again in a moment.");
  if (res.status === 402) throw new Error("AI credits are used up. Add credits to keep using AI.");
  if (res.status === 403) throw new Error("AI isn't available for this workspace right now.");
  if (!res.ok || !res.body) {
    console.error("AI error", res.status, await res.text());
    throw new Error("AI request failed");
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  let failed: string | null = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const ev = JSON.parse(payload);
        if (ev.type === "response.output_text.delta") text += ev.delta ?? "";
        else if (ev.type === "response.failed" || ev.type === "error")
          failed = ev.response?.error?.message ?? ev.message ?? "AI request failed";
      } catch {}
    }
  }
  if (failed) throw new Error(failed);
  if (!text.trim()) throw new Error("The AI didn't return an answer for this email.");
  return text.trim();
}
