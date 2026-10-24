import { Link } from "@tanstack/react-router";
import { Brand } from "./SiteHeader";
import { OS_URL, PRODUCTS } from "./products";
import { GOOGLE_DEV_URL, SERVICES } from "./parent";
import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const link = "inline-flex min-h-10 items-center hover:text-foreground";
  return (
    <footer className="border-t border-border/60 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-12 text-sm sm:px-6 md:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 space-y-3 md:col-span-1">
          <Brand />
          <p className="max-w-xs text-muted-foreground">Mail, Calendar, Drive, Meets and Maps on the domain you already own.</p>
          <p className="max-w-xs text-muted-foreground">Part of <a href={BRAND.localWebsite} className="text-primary hover:underline">{BRAND.name}</a> — local AI resources in {BRAND.location}.</p>
          <p className="text-muted-foreground">{BRAND.serviceArea}</p>
          <ul className="break-words text-muted-foreground">
            <li><a href={`mailto:${BRAND.supportEmail}`} className={link}>{BRAND.supportEmail}</a></li>
            <li><a href={BRAND.callHref} className={link}>Call {BRAND.phone}</a></li>
            <li><a href={BRAND.smsHref} className={link}>Text {BRAND.phone}</a></li>
          </ul>
        </div>
        <nav aria-label="Products">
          <h2 className="font-display font-semibold">Products</h2>
          <ul className="mt-2 text-muted-foreground">
            {PRODUCTS.map((p) => <li key={p.id}><Link to={p.to} className={link}>{p.short}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="Ʒʙɪ">
          <h2 className="font-display font-semibold">Ʒʙɪ</h2>
          <ul className="mt-2 text-muted-foreground">
            <li><Link to="/solutions" className={link}>All 8 tools</Link></li>
            <li><Link to="/services" className={link}>Services</Link></li>
            <li><Link to="/projects" className={link}>Projects</Link></li>
            <li><Link to="/durant" className={link}>Durant, OK</Link></li>
            <li><Link to="/get-started" className={link}>Find the right tool</Link></li>
            <li><a href={GOOGLE_DEV_URL} target="_blank" rel="noopener" className={link}>Built by a Google Certified Developer</a></li>
          </ul>
        </nav>
        <nav aria-label="Services">
          <h2 className="font-display font-semibold">Services</h2>
          <ul className="mt-2 text-muted-foreground">
            {SERVICES.map((s) => <li key={s.slug}><Link to="/services/$slug" params={{ slug: s.slug }} className={link}>{s.name}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="Company">
          <h2 className="font-display font-semibold">Company</h2>
          <ul className="mt-2 text-muted-foreground">
            <li><a href={OS_URL} target="_blank" rel="noopener" className={link}>3ʙɪ OS</a></li>
            <li><Link to="/integrations" className={link}>Integrations</Link></li>
            <li><Link to="/resources" className={link}>AI resources</Link></li>
            <li><Link to="/install" className={link}>Download 3ʙɪ</Link></li>
            <li><Link to="/auth" search={{ mode: "up" }} className={link}>Get started</Link></li>
            <li><Link to="/business" className={link}>Business</Link></li>
            <li><Link to="/contact" className={link}>Contact</Link></li>
            <li><a href={`mailto:${BRAND.supportEmail}?subject=Abuse%20report`} className={link}>Report abuse</a></li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <h2 className="font-display font-semibold">Legal</h2>
          <ul className="mt-2 text-muted-foreground">
            <li><Link to="/privacy" className={link}>Privacy</Link></li>
            <li><Link to="/terms" className={link}>Terms</Link></li>
            <li><Link to="/acceptable-use" className={link}>Acceptable use</Link></li>
            <li><Link to="/products/meet/privacy" className={link}>Meets privacy</Link></li>
            <li><Link to="/products/meet/terms" className={link}>Meets terms</Link></li>
            <li><Link to="/products/meet/acceptable-use" className={link}>Meets acceptable use</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-border/60">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">© {year} {BRAND.name}. All rights reserved. · {BRAND.location}</p>
      </div>
    </footer>
  );
}
