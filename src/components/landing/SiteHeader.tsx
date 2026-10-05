import logoIcon from "@/assets/logo-icon.png";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-display font-bold">
          <img src={logoIcon} alt="" width={28} height={28} className="h-7 w-7" />
          <span className="flex items-baseline gap-1.5">
            <span className="text-2xl leading-none text-primary">3ʙɪ</span>
            <span className="text-sm leading-none">Suite</span>
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <div className="hidden items-center md:flex">
            {[["Mail", "#mail"], ["Calendar", "#calendar"], ["Drive", "#drive"]].map(([l, h]) => (
              <Button key={l} asChild variant="ghost"><a href={`/${h}`}>{l}</a></Button>
            ))}
          </div>
          <Button asChild variant="ghost" className="px-2 sm:px-4">
            <Link to="/integrations" activeProps={{ className: "text-primary" }}>Integrations</Link>
          </Button>
          {signedIn ? (
            <Button asChild><Link to="/mail/$folder" params={{ folder: "inbox" }}>Open inbox</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden sm:inline-flex"><Link to="/auth">Sign in</Link></Button>
              <Button asChild><Link to="/auth" search={{ mode: "up" }}>Get started</Link></Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
