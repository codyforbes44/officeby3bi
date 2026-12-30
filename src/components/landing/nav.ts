import { linkOptions } from "@tanstack/react-router";
import { BookOpen, Compass, Download, FolderKanban, LayoutGrid, LifeBuoy, Monitor, Plug, Sparkles, Wrench, type LucideIcon } from "lucide-react";
import { OS_URL, PRODUCTS } from "./products";
import { GOOGLE_DEV_URL, SERVICES } from "./parent";
import { BRAND } from "@/lib/brand";

/** Single source for the public header menu, the phone menu and the footer. */
type Meta = { label: string; desc?: string; icon?: LucideIcon; badge?: string };
const page = <T,>(meta: Meta, link: T) => ({ ...meta, link });
const outside = (meta: Meta, href: string, newTab = true) => ({ ...meta, href, newTab });

const productEntries = PRODUCTS.map((p) => page({ label: p.short, desc: p.tag, icon: p.icon, ...(p.soon ? { badge: "New" } : {}) }, linkOptions({ to: p.to })));
const serviceEntries = SERVICES.map((s) => page({ label: s.name, icon: s.icon }, linkOptions({ to: "/services/$slug", params: { slug: s.slug } })));

const E = {
  os: outside({ label: "3ʙɪ OS", icon: Monitor, badge: "New" }, OS_URL),
  tools: page({ label: "All tools", icon: LayoutGrid }, linkOptions({ to: "/solutions" })),
  integrations: page({ label: "Integrations", icon: Plug }, linkOptions({ to: "/integrations" })),
  services: page({ label: "All services", icon: Wrench }, linkOptions({ to: "/services" })),
  projects: page({ label: "Recent projects", icon: FolderKanban }, linkOptions({ to: "/projects" })),
  fit: page({ label: "Find the right fit", icon: Compass }, linkOptions({ to: "/get-started" })),
  guide: page({ label: "Email setup guide", desc: "Put email on your own domain", icon: BookOpen }, linkOptions({ to: "/how-to-set-up-email-with-own-domain" })),
  ai: page({ label: "AI resources", desc: "Connect assistants to your workspace", icon: Sparkles }, linkOptions({ to: "/resources" })),
  download: page({ label: "Download the app", desc: "Install on phone or computer", icon: Download }, linkOptions({ to: "/install" })),
  contact: page({ label: "Contact support", desc: "Email, call or text us", icon: LifeBuoy }, linkOptions({ to: "/contact" })),
  pricing: page({ label: "Pricing" }, linkOptions({ to: "/business", hash: "pricing" })),
  abuse: outside({ label: "Report abuse" }, `mailto:${BRAND.supportEmail}?subject=Abuse%20report`, false),
  privacy: page({ label: "Privacy" }, linkOptions({ to: "/privacy" })),
  terms: page({ label: "Terms" }, linkOptions({ to: "/terms" })),
  acceptable: page({ label: "Acceptable use" }, linkOptions({ to: "/acceptable-use" })),
  meetPrivacy: page({ label: "Meets privacy" }, linkOptions({ to: "/products/meet/privacy" })),
  meetTerms: page({ label: "Meets terms" }, linkOptions({ to: "/products/meet/terms" })),
  meetAcceptable: page({ label: "Meets acceptable use" }, linkOptions({ to: "/products/meet/acceptable-use" })),
  googleDev: outside({ label: "Built by a Google Certified Developer" }, GOOGLE_DEV_URL),
};

export type NavEntry = (typeof productEntries)[number] | (typeof serviceEntries)[number] | (typeof E)[keyof typeof E];
export type NavGroup = { id: "products" | "services" | "resources"; label: string; match: string[]; primary: NavEntry[]; more: NavEntry[] };

export const NAV_PRODUCTS: NavGroup = { id: "products", label: "Products", match: ["/products", "/solutions", "/integrations"], primary: productEntries, more: [E.os, E.tools, E.integrations] };
export const NAV_SERVICES: NavGroup = { id: "services", label: "Services", match: ["/services", "/projects", "/get-started"], primary: serviceEntries, more: [E.services, E.projects, E.fit] };
export const NAV_RESOURCES: NavGroup = { id: "resources", label: "Resources", match: ["/resources", "/how-to-set-up-email-with-own-domain", "/install", "/contact"], primary: [E.guide, E.ai, E.download, E.contact], more: [] };
export const NAV_PRICING = E.pricing;
export const NAV_PRICING_MATCH = "/business";

export const FOOTER_COLUMNS: { id: string; label: string; items: NavEntry[] }[] = [
  { id: "products", label: "Products", items: [...productEntries, E.os, E.tools, E.integrations, { ...E.download, label: "Download" }] },
  { id: "services", label: "Services", items: [...serviceEntries, E.services] },
  { id: "company", label: "Company", items: [E.pricing, { ...E.projects, label: "Projects" }, E.ai, E.guide, { ...E.contact, label: "Contact" }, E.abuse] },
  { id: "legal", label: "Legal", items: [E.privacy, E.terms, E.acceptable, E.meetPrivacy, E.meetTerms, E.meetAcceptable] },
];
export const FOOTER_BOTTOM: NavEntry[] = [E.privacy, E.terms, E.googleDev];

export const isActivePath = (pathname: string, prefixes: string[]) => prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
