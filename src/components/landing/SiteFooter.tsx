import { Link } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Brand } from "./SiteHeader";
import { NavLink } from "./NavLink";
import { FOOTER_BOTTOM, FOOTER_COLUMNS } from "./nav";
import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const link = "inline-flex min-h-11 items-center hover:text-foreground md:min-h-10";
  return (
    <footer className="border-t border-border/60 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:px-6 md:py-12 lg:grid-cols-[1.2fr_3.4fr]">
        <div className="space-y-3">
          <Brand />
          <p className="max-w-xs text-muted-foreground">Mail, Calendar, Drive, Meets and Maps on the domain you already own.</p>
          <ul className="break-words text-muted-foreground">
            <li><a href={`mailto:${BRAND.supportEmail}`} className={link}>{BRAND.supportEmail}</a></li>
            <li><a href={BRAND.callHref} className={link}>Call {BRAND.phoneIntl}</a></li>
            <li><a href={BRAND.smsHref} className={link}>Text {BRAND.phoneIntl}</a></li>
          </ul>
          <Button asChild className="h-11 md:h-10"><Link to="/auth" search={{ mode: "up" }}>Start free</Link></Button>
        </div>
        <div className="hidden grid-cols-4 gap-8 md:grid">
          {FOOTER_COLUMNS.map((c) => (
            <nav key={c.id} aria-label={c.label}>
              <h2 className="font-display font-semibold">{c.label}</h2>
              <ul className="mt-2 text-muted-foreground">
                {c.items.map((e) => <li key={e.label}><NavLink entry={e} className={link}>{e.label}</NavLink></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <Accordion type="multiple" className="md:hidden">
          {FOOTER_COLUMNS.map((c) => (
            <AccordionItem key={c.id} value={c.id} className="border-border/60">
              <AccordionTrigger className="min-h-12 py-3 font-display text-base font-semibold hover:no-underline">{c.label}</AccordionTrigger>
              <AccordionContent>
                <nav aria-label={c.label}>
                  <ul className="text-muted-foreground">
                    {c.items.map((e) => <li key={e.label}><NavLink entry={e} className={`${link} w-full`}>{e.label}</NavLink></li>)}
                  </ul>
                </nav>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>© {year} {BRAND.name}. All rights reserved.</p>
          <ul className="flex flex-wrap gap-x-5">
            {FOOTER_BOTTOM.map((e) => <li key={e.label}><NavLink entry={e} className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-9">{e.label}</NavLink></li>)}
          </ul>
        </div>
      </div>
    </footer>
  );
}
