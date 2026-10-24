import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { SERVICES, TOOLS } from "@/components/landing/parent";

const hits = new Map<string, number[]>();

/** Public AI project advisor: suggests Ʒʙɪ tools/services for a described problem. */
export const getAdvice = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ text: z.string().trim().min(10).max(1500) }).parse(d))
  .handler(async ({ data }) => {
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anon";
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
    if (recent.length >= 5) return { error: "You've asked a few times already — please try again in an hour, or just call us." };
    hits.set(ip, [...recent, now]);
    const catalog = [
      "Tools:", ...TOOLS.map((t) => `- ${t.name}: ${t.tag}`),
      "Services:", ...SERVICES.map((s) => `- ${s.name}: ${s.tag}`),
    ].join("\n");
    const prompt = `You are a friendly advisor for Ʒʙɪ (3BI), a local AI resources team in Durant, OK. Using ONLY the catalog below, recommend 1-3 tools or services that fit the visitor's problem. Write plain English for a small-business owner, no jargon, under 120 words. Format: a short bullet per recommendation ("Name — why it helps"), then one line "Next step:" suggesting a free 30-minute chat. Never invent prices or features.\n\n${catalog}\n\nVisitor: """${data.text}"""`;
    try {
      const { runAi } = await import("./ai.server");
      return { text: await runAi("lovable", prompt) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Couldn't get a suggestion right now." };
    }
  });
