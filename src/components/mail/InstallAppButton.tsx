import { useEffect, useState } from "react";
import { Download, Share, SquarePlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Install button: native prompt on Chrome/Edge/Android, step-by-step help on iPhone/iPad/Safari. Hidden once installed. */
export function InstallAppButton({ className }: { className?: string }) {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(true);
  const [isApple, setIsApple] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua);
    setIsApple(ios || safari);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!deferred && !isApple)) return null;

  const onClick = async () => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      setDeferred(null);
    } else setHelp(true);
  };

  const ios = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <>
      <button type="button" className={className} onClick={onClick}>
        <Download className="h-4 w-4" aria-hidden /> Install app
      </button>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="secure-electric secure-overlay">
          <DialogHeader>
            <DialogTitle>Install 3ʙɪ Mail</DialogTitle>
            <DialogDescription>Open it from your home screen or Dock like any other app.</DialogDescription>
          </DialogHeader>
          {ios ? (
            <ol className="space-y-3 text-sm">
              <li className="flex items-center gap-2">
                1. Tap <Share className="h-4 w-4 text-primary" aria-label="Share" /> Share in Safari's toolbar.
              </li>
              <li className="flex items-center gap-2">
                2. Choose <SquarePlus className="h-4 w-4 text-primary" aria-hidden /> Add to Home Screen.
              </li>
              <li>3. Tap Add.</li>
            </ol>
          ) : (
            <ol className="space-y-3 text-sm">
              <li className="flex items-center gap-2">
                1. Click <Share className="h-4 w-4 text-primary" aria-label="Share" /> Share in Safari's toolbar (or the File menu).
              </li>
              <li>2. Choose Add to Dock.</li>
              <li>3. Click Add.</li>
            </ol>
          )}
          <Button onClick={() => setHelp(false)} className="mt-2">Got it</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
