export const RESOURCE_CATEGORIES = ["Assistants", "Writing", "Images & video", "Research", "Developer tools", "Productivity", "SaaS", "Finance", "Biohacking"] as const;
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export type Resource = { name: string; url: string; category: ResourceCategory; description: string; affiliate: boolean; featured?: boolean };

/** Swap `url` for the affiliate link and set `affiliate: true` when a partner link is available. */
export const RESOURCES: Resource[] = [
  { name: "ChatGPT", url: "https://chatgpt.com", category: "Assistants", description: "OpenAI's general-purpose assistant for questions, writing and analysis.", affiliate: false },
  { name: "Claude", url: "https://claude.ai", category: "Assistants", description: "Anthropic's assistant, strong at long documents and careful writing.", affiliate: false },
  { name: "Gemini", url: "https://gemini.google.com", category: "Assistants", description: "Google's assistant, connected to Search and Google apps.", affiliate: false },
  { name: "Perplexity", url: "https://www.perplexity.ai", category: "Research", description: "Answer engine that cites its sources.", affiliate: false },
  { name: "Midjourney", url: "https://www.midjourney.com", category: "Images & video", description: "Striking AI images from a text prompt.", affiliate: false },
  { name: "Runway", url: "https://runwayml.com", category: "Images & video", description: "AI video generation and editing.", affiliate: false },
  { name: "ElevenLabs", url: "https://elevenlabs.io", category: "Images & video", description: "Natural AI voices, voiceovers and dubbing.", affiliate: false },
  { name: "Jasper", url: "https://www.jasper.ai", category: "Writing", description: "On-brand marketing copy for businesses.", affiliate: false },
  { name: "Grammarly", url: "https://www.grammarly.com", category: "Writing", description: "Grammar, tone and clarity help everywhere you type.", affiliate: false },
  { name: "Notion AI", url: "https://www.notion.so/product/ai", category: "Productivity", description: "Notes, docs and wikis with built-in AI.", affiliate: false },
  { name: "Cursor", url: "https://cursor.com", category: "Developer tools", description: "AI-first code editor.", affiliate: false },
  { name: "GitHub Copilot", url: "https://github.com/features/copilot", category: "Developer tools", description: "AI pair programmer inside your editor.", affiliate: false },

  // Partner picks — affiliate program entries (from the reviewed list).
  { name: "HubSpot", url: "https://www.hubspot.com", category: "SaaS", description: "All-in-one CRM, marketing and sales platform with transparent partner terms.", affiliate: true, featured: true },
  { name: "Semrush", url: "https://www.semrush.com", category: "SaaS", description: "SEO, content and competitor research suite for growing traffic.", affiliate: true, featured: true },
  { name: "SoFi", url: "https://www.sofi.com", category: "Finance", description: "Banking, investing and loans for people working toward financial independence.", affiliate: true, featured: true },
  { name: "Nootropics Depot", url: "https://nootropicsdepot.com", category: "Biohacking", description: "Lab-tested supplements for focus, sleep and longevity, with strict content standards.", affiliate: true, featured: true },
  { name: "GetResponse", url: "https://www.getresponse.com", category: "SaaS", description: "Email marketing, automation and landing pages for growing audiences.", affiliate: true },
  { name: "AWeber", url: "https://www.aweber.com", category: "SaaS", description: "Straightforward email newsletters and automation for small businesses.", affiliate: true },
  { name: "ActiveCampaign", url: "https://www.activecampaign.com", category: "SaaS", description: "Email automation and CRM built for customer experience workflows.", affiliate: true },
  { name: "Interactive Brokers", url: "https://www.interactivebrokers.com", category: "Finance", description: "Global brokerage with low-cost trading across markets worldwide.", affiliate: true },
  { name: "Kraken", url: "https://www.kraken.com", category: "Finance", description: "Cryptocurrency exchange known for security and deep liquidity.", affiliate: true },
  { name: "M1 Finance", url: "https://www.m1.com", category: "Finance", description: "Investing and banking with automated, customizable portfolios.", affiliate: true },
  { name: "Whoop", url: "https://www.whoop.com", category: "Biohacking", description: "Wearable that tracks recovery, strain and sleep for athletes.", affiliate: true },
  { name: "Eight Sleep", url: "https://www.eightsleep.com", category: "Biohacking", description: "Smart mattress cover that optimizes sleep temperature automatically.", affiliate: true },
  { name: "Ritual", url: "https://ritual.com", category: "Biohacking", description: "Transparent multivitamins with traceable, science-backed ingredients.", affiliate: true },
  { name: "iHerb", url: "https://www.iherb.com", category: "Biohacking", description: "Huge selection of vitamins, supplements and wellness products.", affiliate: true },
];
