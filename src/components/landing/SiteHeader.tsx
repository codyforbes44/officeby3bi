import logoIcon from "@/assets/logo-icon.png";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Download, Menu, Monitor, Plug, Sparkles, LifeBuoy } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { OS_URL, PRODUCTS } from "./products";

const PARENT_LINKS = [
  { to: "/solutions", label: "Solutions" },
  { to: "/services", label: "Services" },
  { to: "/projects", label: "Projects" },
  { to: "/durant", label: "Durant" },
  { to: "/get-started", label: "Get started" },
] as const;
import { BRAND } from "@/lib/brand";

export function Brand() {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-1.5 font-display sm:gap-2 md:shrink-0" aria-label="Office by 3ʙɪ home">
      <img src={logoIcon} alt="3ʙɪ" width={28} height={28} className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
      <span className="flex min-w-0 items-baseline gap-1 leading-none sm:gap-2">
        <span className="truncate text-[14px] font-bold tracking-tight sm:text-[17px]">Office</span>
        <span className="shrink-0 text-[10px] font-medium text-muted-foreground sm:text-xs sm:tracking-wide">by Ʒʙɪ</span>
      </span>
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

export function SiteHeader() {
  const signedIn = useSignedIn();
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 md:flex">
        <Brand />
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex">
          <div className="relative" onMouseLeave={() => setProducts(false)}>
            <Button variant="ghost" aria-expanded={products} aria-haspopup="true" onClick={() => setProducts((v) => !v)} onMouseEnter={() => setProducts(true)}>
              Products <ChevronDown className="h-4 w-4" aria-hidden />
            </Button>
            {products && (
              <div className="absolute left-0 top-full w-[34rem] pt-2">
                <ul className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-popover p-2 shadow-xl">
                  {PRODUCTS.map((p) => (
                    <li key={p.id}>
                      <Link to={p.to} onClick={() => setProducts(false)} className="flex gap-3 rounded-xl p-3 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10"><p.icon className="h-5 w-5 text-primary" aria-hidden /></span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 font-medium">{p.name}{p.soon && <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">NEW</span>}</span>
                          <span className="block text-sm text-muted-foreground">{p.tag}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {PRODUCTS.map((p) => (
            <Button key={p.id} asChild variant="ghost" className="hidden lg:inline-flex">
              <Link to={p.to} activeProps={{ className: "text-primary" }}>{p.short}</Link>
            </Button>
          ))}
          <div className="group relative">
            <Button variant="ghost" aria-haspopup="true">Ʒʙɪ <ChevronDown className="h-4 w-4" aria-hidden /></Button>
            <div className="invisible absolute left-0 top-full w-52 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <ul className="rounded-2xl border border-border bg-popover p-2 shadow-xl">
                {PARENT_LINKS.map((l) => <li key={l.to}><Link to={l.to} className="flex min-h-10 items-center rounded-lg px-3 text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none">{l.label}</Link></li>)}
              </ul>
            </div>
          </div>
          <Button asChild variant="ghost" className="hidden xl:inline-flex"><Link to="/integrations" activeProps={{ className: "text-primary" }}>Integrations</Link></Button>
          <Button asChild variant="ghost" className="hidden xl:inline-flex"><Link to="/resources" activeProps={{ className: "text-primary" }}>Resources</Link></Button>
          <Button asChild variant="ghost"><a href={OS_URL} target="_blank" rel="noopener" className="gap-1.5">3ʙɪ OS<span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none text-primary-foreground">New</span></a></Button>
        </nav>
        <div className="flex items-center gap-1 md:ml-auto md:gap-2">
          <Button asChild variant="ghost" size="icon" className="hidden md:inline-flex" title="Contact support"><Link to="/contact" aria-label="Contact support"><LifeBuoy className="h-4 w-4" /></Link></Button>
          {signedIn ? (
            <Button asChild className="h-11 md:h-10"><Link to="/mail/$folder" params={{ folder: "inbox" }}>Open app</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden md:inline-flex"><Link to="/auth">Sign in</Link></Button>
              <Button asChild className="h-11 px-3 sm:px-4 md:h-10"><Link to="/auth" search={{ mode: "up" }}>Get started</Link></Button>
            </>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11 md:hidden" aria-label="Open menu"><Menu className="h-6 w-6" /></Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="public-electric max-h-[90dvh] overflow-y-auto rounded-t-xl border-primary/20 bg-card pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted" />
              <a href={OS_URL} target="_blank" rel="noopener" onClick={() => setOpen(false)} className="mb-4 flex min-h-16 items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 active:bg-accent">
                <Monitor className="h-6 w-6 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1"><span className="block font-display font-semibold">3ʙɪ OS</span><span className="block text-xs text-muted-foreground">Your whole business on one screen</span></span>
                <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase text-primary-foreground">New</span>
              </a>
              <p className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Products</p>
              <ul className="mt-2 grid grid-cols-2 gap-2">
                {PRODUCTS.map((p) => (
                  <li key={p.id}>
                    <Link to={p.to} onClick={() => setOpen(false)} className="flex min-h-24 flex-col justify-between rounded-2xl border border-border bg-card p-4 active:bg-accent">
                      <p.icon className="h-6 w-6 text-primary" aria-hidden />
                      <span>
                        <span className="block font-display font-semibold">{p.short}</span>
                        <span className="block text-xs text-muted-foreground">{p.tag}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ʒʙɪ · Durant, OK</p>
              <ul className="mt-2 grid grid-cols-2 gap-2">
                {PARENT_LINKS.map((l) => <li key={l.to}><Link to={l.to} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-xl border border-border px-3 text-sm font-medium active:bg-accent">{l.label}</Link></li>)}
              </ul>
              <div className="mt-4 grid gap-2">
                <Link to="/contact" onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium active:bg-accent"><LifeBuoy className="h-5 w-5 text-primary" aria-hidden /> Contact support</Link>
                <a href={BRAND.website} className="flex min-h-12 items-center px-3 text-sm text-muted-foreground">Part of {BRAND.name}</a>
                <Link to="/install" onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium active:bg-accent">
                  <Download className="h-5 w-5 text-primary" aria-hidden /> Download 3ʙɪ
                </Link>
                <Link to="/integrations" onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium active:bg-accent">
                  <Plug className="h-5 w-5 text-primary" aria-hidden /> Integrations
                </Link>
                <Link to="/resources" onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium active:bg-accent">
                  <Sparkles className="h-5 w-5 text-primary" aria-hidden /> AI resources
                </Link>
                {!signedIn && (
                  <Button asChild variant="outline" size="lg" className="h-12"><Link to="/auth" onClick={() => setOpen(false)}>Sign in</Link></Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
