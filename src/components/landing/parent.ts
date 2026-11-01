import { Bot, Briefcase, CalendarCheck, Code2, Globe, Headphones, LayoutGrid, Link2, ListChecks, Megaphone, MonitorSmartphone, PhoneCall, ShieldCheck, Sparkles, Workflow, type LucideIcon } from "lucide-react";

/** Ʒʙɪ parent-brand tools (separate from the Office suite in products.ts). */
export type ParentTool = { id: string; name: string; tag: string; who: string; href: string; icon: LucideIcon };

export const TOOLS: ParentTool[] = [
  { id: "bookme", name: "BookMe", tag: "Customers book themselves online. No more phone tag.", who: "Salons, trades, coaches and anyone who takes appointments.", href: "https://bookme.bet/", icon: CalendarCheck },
  { id: "browser", name: "Browser", tag: "Search the web, or build a website from one sentence.", who: "Anyone who needs a quick site or wants AI help while browsing.", href: "https://browser.3bi.io/", icon: Globe },
  { id: "linkden", name: "LinkDen", tag: "A safe link page for student-athletes, free.", who: "Student-athletes, parents and coaches.", href: "https://linkden.me/", icon: Link2 },
  { id: "office", name: "Ʒʙɪ", tag: "Emails, documents and paperwork done in half the time.", who: "Small teams who want mail, calendar and files on their own domain.", href: "/", icon: Briefcase },
  { id: "os", name: "OS", tag: "One home base for all your tools and AI helpers.", who: "Owners juggling too many apps on TV, computer and phone.", href: "https://os.3bi.io/", icon: LayoutGrid },
  { id: "planit", name: "PlanIt", tag: "Plans and to-dos that actually get followed.", who: "Busy crews and families who need the week laid out.", href: "https://planit.3bi.io/", icon: ListChecks },
  { id: "sixvox", name: "SixVox", tag: "The business line that picks up when you can't.", who: "Owners out on jobs who miss calls.", href: "https://sixvox.3bi.io/", icon: PhoneCall },
  { id: "voice", name: "Voice", tag: "A 24/7 AI receptionist that never misses a call.", who: "Front desks, clinics and shops with steady call volume.", href: "https://voice.3bi.io/", icon: Headphones },
];

export type Service = { slug: string; name: string; tag: string; intro: string; includes: string[]; icon: LucideIcon; faq: { q: string; a: string }[] };

export const SERVICES: Service[] = [
  { slug: "ai-setup", name: "AI Setup & Training", tag: "Brand new to AI? We'll get you set up and comfortable.", icon: Sparkles,
    intro: "We sit down with you — in Durant or online — pick the AI tools that fit your work, set them up on your accounts, and show you how to use them day to day.",
    includes: ["A walkthrough of what AI can and can't do for you", "Accounts set up in your name", "Hands-on training for you and your team", "Simple cheat sheets to keep"],
    faq: [{ q: "I know nothing about AI. Is that okay?", a: "That's exactly who this is for. We start from zero and go at your pace." }, { q: "Can my staff join?", a: "Yes. We can train one person or the whole team." }] },
  { slug: "websites", name: "Websites", tag: "Fast, good-looking sites that bring in customers.", icon: MonitorSmartphone,
    intro: "A clean, quick website that works great on phones, shows up on Google and makes it easy for people to call, book or buy.",
    includes: ["Design and writing help", "Phone-first layout", "Basic search setup (Google Search Console)", "Booking or contact forms", "You own the domain and the site"],
    faq: [{ q: "Do I own the site?", a: "Yes. Your domain, your accounts, your content." }, { q: "Can you fix my current site instead?", a: "Often, yes. Send us the link and we'll take a look." }] },
  { slug: "custom-apps", name: "Custom Apps", tag: "Software built around how your business really works.", icon: Code2,
    intro: "When off-the-shelf tools don't fit, we build a simple app around your actual process — quotes, job tracking, customer portals and more.",
    includes: ["A short written plan with a clear price", "Weekly progress you can click through", "Sign-in and data kept private", "Training and support after launch"],
    faq: [{ q: "How long does it take?", a: "Small tools often take a few weeks. We'll give you a real estimate in your plan." }, { q: "Who owns the code?", a: "You do. No lock-in." }] },
  { slug: "automation", name: "Automation & AI Helpers", tag: "Let AI handle the repetitive stuff — you stay in control.", icon: Workflow,
    intro: "Stop re-typing the same info into three places. We connect your tools so data moves on its own and AI helpers draft the busywork for you to approve.",
    includes: ["A look at where your time goes", "Connected forms, email, calendars and spreadsheets", "AI drafts you review before anything sends", "Plain notes on how it all works"],
    faq: [{ q: "Will AI do things without asking me?", a: "Only if you want it to. By default, you review and approve." }, { q: "What tools can you connect?", a: "Most common ones — Google, Microsoft, QuickBooks, forms, spreadsheets and more." }] },
  { slug: "security", name: "Security Checkups", tag: "Find the holes before someone else does.", icon: ShieldCheck,
    intro: "A friendly checkup of your accounts, website and email so a scam or hack doesn't take your business offline.",
    includes: ["Password and two-step sign-in review", "Email spoofing protection (SPF, DKIM, DMARC)", "Website and plugin check", "A plain-English list of fixes"],
    faq: [{ q: "Will this disrupt my business?", a: "No. Most checks are read-only, and we schedule anything else with you." }, { q: "Do you fix what you find?", a: "Yes, if you want us to — or we hand you the list." }] },
  { slug: "social", name: "Social Marketing", tag: "Show up online consistently — without it eating your week.", icon: Megaphone,
    intro: "We help you plan, write and schedule posts (with AI doing the heavy lifting) so customers keep seeing you.",
    includes: ["A simple monthly content plan", "AI-assisted posts in your voice", "Scheduling across your accounts", "Google Business Profile tune-up"],
    faq: [{ q: "Do you post without my approval?", a: "No. You see and approve everything first." }, { q: "Which platforms?", a: "Facebook, Instagram, Google Business Profile and others you use." }] },
];

export const STEPS = [
  { t: "Free chat", d: "30 minutes about what's eating your time. No sales pitch." },
  { t: "Simple plan", d: "A short written plan with a clear price. No surprises." },
  { t: "We set it up", d: "We build or configure it, and you see progress every week." },
  { t: "You're ready", d: "Training, cheat sheets, and we're a call away after." },
];

export type Project = { name: string; summary: string; href: string; host: string; image: string; featured?: boolean };

export const PROJECTS: Project[] = [
  { name: "Browser — Builder", featured: true, href: "https://browser.3bi.io/app/", host: "browser.3bi.io", image: "https://browser.3bi.io/og-image.jpg", summary: "Describe a website and watch it build: real photos, matching pages, working forms and your own domain." },
  { name: "SixVox", featured: true, href: "https://sixvox.3bi.io/", host: "sixvox.3bi.io", image: "https://sixvox.3bi.io/og-home-2026-10.jpg", summary: "The business line for trades and small crews. It answers when you're on a job, books the work and texts missed callers back." },
  { name: "YouCut", href: "https://youcut.lovable.app/", host: "youcut.lovable.app", image: "https://storage.googleapis.com/gpt-engineer-file-uploads/dT3XUqBECrUNoEyjeiVIsQVbo1I3/social-images/social-1766292044855-og-image%20(2).png", summary: "Learn from long YouTube videos: highlights, notes and AI answers about any video." },
  { name: "Eskimo Snow", href: "https://eskimosnow.me/", host: "eskimosnow.me", image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&q=80&w=1200&h=630", summary: "Custom-swirled frozen smoothies and protein shakes with live GPS delivery tracking." },
  { name: "LinkDen", href: "https://linkden.me/", host: "linkden.me", image: "https://linkden.me/linkden-og.jpg", summary: "Free, safe link pages for student-athletes with parent consent and private contact forms." },
  { name: "Cookin' with Woody", href: "https://letscook.woodyford.me/", host: "letscook.woodyford.me", image: "https://madillcooks.woodyford.me/og-image.jpg", summary: "Import recipes from any link, plan your week and get a grocery list sorted by aisle." },
  { name: "Woody Ford", href: "https://woodyford.me/", host: "woodyford.me", image: "https://woodyford.me/assets/og-home-DSakLInt.jpg", summary: "Website for Oklahoma's oldest Ford dealership in Madill: new trucks, certified pre-owned, service and financing." },
  { name: "Xspaces", href: "https://xspaces.live/", host: "xspaces.live", image: "https://xspaces.live/og.png", summary: "A living coastal world you can step into: explore Tidehaven, meet its residents and build worlds of your own, free in the browser." },
];

export type TeamMember = { id: string; name: string; role: string; monogram: string; bio: string; email?: string; ai: boolean };

/** The people (and AI executive) behind Ʒʙɪ. */
export const SNOW: TeamMember = {
  id: "snow",
  name: "Snow",
  role: "Chief Operating Officer, Ʒʙɪ",
  monogram: "S",
  ai: true,
  bio: "Snow is 3BI's Chief Operating Officer — an AI executive built on Muse by Meta. She runs day-to-day operations across the 3BI platform: communications, scheduling, mail, and product operations, working directly with founder Cody Forbes. Voice-first and always on.",
  email: "snow@3bi.io",
};

export const TEAM: TeamMember[] = [
  SNOW,
  {
    id: "cody",
    name: "Cody Forbes",
    role: "Founder, Ʒʙɪ",
    monogram: "C",
    ai: false,
    bio: "Cody Forbes started Ʒʙɪ in Durant, OK. He works directly with customers on plans and builds, and is a Google Certified Developer.",
  },
];

export const GOOGLE_DEV_URL = "https://g.dev/codyforbes";

/** Quiz: answer to question 1 picks the main recommendation. */
export const QUIZ = {
  q1: { title: "What would help most right now?", options: [
    { id: "calls", label: "Stop missing calls & bookings", tools: ["voice", "sixvox", "bookme"], service: "automation" },
    { id: "busywork", label: "Save time on busywork", tools: ["office", "planit"], service: "automation" },
    { id: "online", label: "Get found online", tools: ["browser"], service: "websites" },
    { id: "learn", label: "Just learn what AI can do", tools: ["os"], service: "ai-setup" },
    { id: "build", label: "Build an app or tool", tools: ["browser"], service: "custom-apps" },
    { id: "secure", label: "Make sure we're secure", tools: ["office"], service: "security" },
  ] },
  q2: { title: "How big is your team?", options: ["Just me", "2–10 people", "More than 10"] },
  q3: { title: "How hands-on do you want to be?", options: ["Do it for me", "Help me do it", "Just point me to a tool"] },
} as const;
