export const RESOURCE_CATEGORIES = ["Assistants", "Writing", "Images & video", "Research", "Developer tools", "Productivity"] as const;
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export type Resource = { name: string; url: string; category: ResourceCategory; description: string; affiliate: boolean };

/** Swap `url` for the affiliate link and set `affiliate: true` when a partner link is available. */
export const RESOURCES: Resource[] = [
  { name: "ChatGPT", url: "https://chatgpt.com", category: "Assistants", description: "OpenAI's general-purpose assistant for questions, writing and analysis.", affiliate: false },
  { name: "Claude", url: "https://claude.ai", category: "Assistants", description: "Anthropic's assistant, strong at long documents and careful writing.", affiliate: false },
  { name: "Gemini", url: "https://gemini.google.com", category: "Assistants", description: "Google's assistant, connected to Search and Google apps.", affiliate: false },
  { name: "Perplexity", url: "https://www.perplexity.ai", category: "Research", description: "Answer engine that cites its sources.", affiliate: false },
  { name: "Midjourney", url: "https://www.midjourney.com", category: "Images & video", description: "Striking AI images from a text prompt.", affiliate: false },
  { name: "Runway", url: "https://runwayml.com", category: "Images & video", description: "AI video generation and editing.", affiliate: false },
  { name: "ElevenLabs", url: "https://elevenlabs.io", category: "Images & video", description: "Natural AI voices, voiceovers and dubbing.", affiliate: false },
  { name: "Jasper", url: "https://www.jasper.ai", category: "Writing", description: "On-brand marketing copy for teams.", affiliate: false },
  { name: "Grammarly", url: "https://www.grammarly.com", category: "Writing", description: "Grammar, tone and clarity help everywhere you type.", affiliate: false },
  { name: "Notion AI", url: "https://www.notion.so/product/ai", category: "Productivity", description: "Notes, docs and wikis with built-in AI.", affiliate: false },
  { name: "Cursor", url: "https://cursor.com", category: "Developer tools", description: "AI-first code editor.", affiliate: false },
  { name: "GitHub Copilot", url: "https://github.com/features/copilot", category: "Developer tools", description: "AI pair programmer inside your editor.", affiliate: false },
];
