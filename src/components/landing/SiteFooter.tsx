import { Link } from "@tanstack/react-router";
import logoIcon from "@/assets/logo-icon.png";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border/60 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6 md:grid-cols-4">
        <div className="space-y-3">
          <Link to="/" className="flex items-center gap-2 font-display font-semibold">
            <img src={logoIcon} alt="" className="h-7 w-7" />
            <span><span className="text-primary">3ʙɪ</span> Mail</span>
          </Link>
          <p className="text-muted-foreground">Email on your own domain, with AI built in.</p>
        </div>
        <nav aria-label="Product" className="space-y-2">
          <h2 className="font-display font-semibold">Product</h2>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link to="/auth" search={{ mode: "up" }} className="hover:text-foreground">Get started</Link></li>
            <li><Link to="/auth" className="hover:text-foreground">Sign in</Link></li>
            <li><Link to="/integrations" hash="mcp" className="hover:text-foreground">MCP server</Link></li>
            <li><Link to="/integrations" hash="muse" className="hover:text-foreground">Meta Muse</Link></li>
          </ul>
        </nav>
        <nav aria-label="Legal" className="space-y-2">
          <h2 className="font-display font-semibold">Legal</h2>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-foreground">Terms of Service</Link></li>
            <li><Link to="/acceptable-use" className="hover:text-foreground">Acceptable Use</Link></li>
          </ul>
        </nav>
        <nav aria-label="Support" className="space-y-2">
          <h2 className="font-display font-semibold">Support</h2>
          <ul className="space-y-2 text-muted-foreground">
            <li><a href="mailto:c@3bi.io" className="hover:text-foreground">Contact</a></li>
            <li><a href="mailto:c@3bi.io?subject=Abuse%20report" className="hover:text-foreground">Report abuse</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-border/60">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          © {year} 3ʙɪ Mail. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
