import { useEffect, useState } from "react";
import { Download, Loader2, Share, SquarePlus } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallDownloadButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const [platform, setPlatform] = useState("other");
  const [error, setError] = useState("");
  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone)");
    const update = () => setInstalled(media.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    update();
    const ua = navigator.userAgent;
    setPlatform(/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1) ? "ios" : /Android/.test(ua) ? "android" : /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) ? "safari" : "other");
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const complete = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", complete);
    media.addEventListener("change", update);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", complete);
      media.removeEventListener("change", update);
    };
  }, []);
  const install = async () => {
    setError("");
    if (!prompt) { setHelp(true); return; }
    setBusy(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch { setError("Installation didn’t open. Try your browser’s install menu."); setHelp(true); }
    finally { setBusy(false); setPrompt(null); }
  };
  return <>
    {installed ? <Button asChild size="lg" className="h-12"><Link to="/mail/$folder" params={{ folder: "inbox" }}>Open 3ʙɪ</Link></Button> :
      <Button size="lg" className="h-12 px-7" onClick={install} disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />} {busy ? "Opening…" : "Download 3ʙɪ"}</Button>}
    <Dialog open={help} onOpenChange={setHelp}>
      <DialogContent className="public-electric">
        <DialogHeader><DialogTitle>Install 3ʙɪ</DialogTitle><DialogDescription>All five apps, with one icon. Install directly from your browser — no app store download.</DialogDescription></DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {platform === "ios" ? <ol className="space-y-3 text-sm"><li>1. Open this page in Safari.</li><li className="flex items-center gap-2">2. Tap <Share className="size-4 text-primary" aria-hidden /> Share.</li><li className="flex items-center gap-2">3. Choose <SquarePlus className="size-4 text-primary" aria-hidden /> Add to Home Screen, then Add.</li></ol> :
          platform === "safari" ? <ol className="space-y-3 text-sm"><li>1. Open the File menu in Safari.</li><li>2. Choose Add to Dock (macOS Sonoma or later).</li><li>3. Click Add.</li></ol> :
          <ol className="space-y-3 text-sm"><li>1. Open this page in {platform === "android" ? "Chrome" : "Chrome or Edge"}.</li><li>2. Open the browser menu and choose {platform === "android" ? "Install app or Add to Home screen" : "Install 3ʙɪ, or Apps → Install this site as an app"}.</li><li>3. Confirm Install. If the option isn’t available, you can still use 3ʙɪ in your browser.</li></ol>}
        <Button onClick={() => setHelp(false)}>Got it</Button>
      </DialogContent>
    </Dialog>
  </>;
}