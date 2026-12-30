import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, LifeBuoy, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConnectedOrbitLogo } from "@/components/ConnectedOrbitLogo";
import { cn } from "@/lib/utils";
import { NavLink } from "./NavLink";
import { NAV_PRICING, NAV_PRICING_MATCH, NAV_PRODUCTS, NAV_RESOURCES, NAV_SERVICES, isActivePath, type NavEntry, type NavGroup } from "./nav";

export function Brand({ wordmark = true }: { wordmark?: boolean }) {
  return (
    <Link to="/" className="inline-flex min-h-11 min-w-11 items-center justify-self-start font-display md:shrink-0" aria-label="Ʒʙɪ home">
      <ConnectedOrbitLogo size={28} alt="" className={wordmark ? "mr-2 h-7 w-7 shrink-0" : "h-7 w-7 shrink-0"} />{wordmark && <span className="truncate text-[14px] font-bold tracking-tight leading-none sm:text-[17px]">Ʒʙɪ</span>}
    </Link>
  );
}

function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  return signedIn;
}

function Badge({ children }: { children: string }) {
  return <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none text-primary-foreground">{children}</span>;
}

function EntryBody({ entry }: { entry: NavEntry }) {
  const Icon = entry.icon;
  return (
    <>
      {Icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10"><Icon className="h-5 w-5 text-primary" aria-hidden /></span>}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-medium">{entry.label}{entry.badge && <Badge>{entry.badge}</Badge>}</span>
        {entry.desc && <span className="block text-sm text-muted-foreground">{entry.desc}</span>}
      </span>
    </>
  );
}

function DesktopGroup({ group, active }: { group: NavGroup; active: boolean }) {
  const wide = group.id === "products";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" data-active={active || undefined} className={cn("px-3", active && "text-primary")}>
          {group.label} <ChevronDown className="h-4 w-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className={cn("public-electric rounded-2xl border-border p-2 shadow-xl", wide ? "w-[34rem]" : "w-80")}>
        <div className={cn("grid gap-1", wide && "grid-cols-2")}>
          {group.primary.map((e) => (
            <DropdownMenuItem key={e.label} asChild>
              <NavLink entry={e} className="flex cursor-pointer items-center gap-3 rounded-xl p-3"><EntryBody entry={e} /></NavLink>
            </DropdownMenuItem>
          ))}
        </div>
        {group.more.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <div className={cn("grid gap-1", wide && "grid-cols-3")}>
              {group.more.map((e) => (
                <DropdownMenuItem key={e.label} asChild>
                  <NavLink entry={e} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm">{e.label}{e.badge && <Badge>{e.badge}</Badge>}</NavLink>
                </DropdownMenuItem>
              ))}
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const row = "flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium active:bg-accent";

function MobileGroup({ group, onPick }: { group: NavGroup; onPick: () => void }) {
  return (
    <AccordionItem value={group.id} className="border-border/60">
      <AccordionTrigger className="min-h-12 px-1 py-3 font-display text-base font-semibold hover:no-underline">{group.label}</AccordionTrigger>
      <AccordionContent className="pb-3">
        {group.id === "products" ? (
          <ul className="grid grid-cols-2 gap-2">
            {group.primary.map((e) => (
              <li key={e.label}>
                <NavLink entry={e} onClick={onPick} className="flex min-h-24 flex-col justify-between rounded-2xl border border-border bg-card p-4 active:bg-accent">
                  {e.icon && <e.icon className="h-6 w-6 text-primary" aria-hidden />}
                  <span><span className="block font-display font-semibold">{e.label}</span><span className="block text-xs text-muted-foreground">{e.desc}</span></span>
                </NavLink>
              </li>
            ))}
          </ul>
        ) : (
          <ul>{group.primary.map((e) => <li key={e.label}><NavLink entry={e} onClick={onPick} className={row}>{e.icon && <e.icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />}{e.label}</NavLink></li>)}</ul>
        )}
        {group.more.length > 0 && (
          <ul className="mt-2 border-t border-border/60 pt-2">
            {group.more.map((e) => <li key={e.label}><NavLink entry={e} onClick={onPick} className={cn(row, "text-sm text-muted-foreground")}>{e.label}{e.badge && <Badge>{e.badge}</Badge>}</NavLink></li>)}
          </ul>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

export function SiteHeader() {
  const signedIn = useSignedIn();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const close = () => setOpen(false);
  const pricingActive = isActivePath(pathname, [NAV_PRICING_MATCH]);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 md:flex">
        <Brand wordmark={false} />
        <nav aria-label="Main" className="hidden items-center md:flex lg:ml-4 lg:gap-1">
          <DesktopGroup group={NAV_PRODUCTS} active={isActivePath(pathname, NAV_PRODUCTS.match)} />
          <DesktopGroup group={NAV_SERVICES} active={isActivePath(pathname, NAV_SERVICES.match)} />
          <Button asChild variant="ghost" className={cn("px-3", pricingActive && "text-primary")}><NavLink entry={NAV_PRICING}>{NAV_PRICING.label}</NavLink></Button>
          <DesktopGroup group={NAV_RESOURCES} active={isActivePath(pathname, NAV_RESOURCES.match)} />
        </nav>
        <div className="flex items-center gap-1 md:ml-auto md:gap-2">
          <Button asChild variant="ghost" size="icon" className="hidden lg:inline-flex" title="Contact support"><Link to="/contact" aria-label="Contact support"><LifeBuoy className="h-4 w-4" /></Link></Button>
          {signedIn ? (
            <Button asChild className="h-11 md:h-10"><Link to="/mail/$folder" params={{ folder: "inbox" }}>Open app</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden md:inline-flex"><Link to="/auth">Sign in</Link></Button>
              <Button asChild className="h-11 px-3 sm:px-4 md:h-10"><Link to="/auth" search={{ mode: "up" }}>Start free</Link></Button>
            </>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11 md:hidden" aria-label="Open menu"><Menu className="h-6 w-6" /></Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="public-electric flex max-h-[90dvh] flex-col gap-0 rounded-t-xl border-primary/20 bg-card p-0">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4">
                <div aria-hidden className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-muted" />
                <nav aria-label="Menu">
                  <Accordion type="single" collapsible defaultValue="products">
                    <MobileGroup group={NAV_PRODUCTS} onPick={close} />
                    <MobileGroup group={NAV_SERVICES} onPick={close} />
                    <div className="border-b border-border/60 py-1">
                      <NavLink entry={NAV_PRICING} onClick={close} className="flex min-h-12 items-center px-1 font-display text-base font-semibold active:bg-accent">{NAV_PRICING.label}</NavLink>
                    </div>
                    <MobileGroup group={NAV_RESOURCES} onPick={close} />
                  </Accordion>
                </nav>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-border/60 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                {signedIn ? (
                  <Button asChild size="lg" className="col-span-2 h-12"><Link to="/mail/$folder" params={{ folder: "inbox" }} onClick={close}>Open app</Link></Button>
                ) : (
                  <>
                    <Button asChild variant="outline" size="lg" className="h-12"><Link to="/auth" onClick={close}>Sign in</Link></Button>
                    <Button asChild size="lg" className="h-12"><Link to="/auth" search={{ mode: "up" }} onClick={close}>Start free</Link></Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
