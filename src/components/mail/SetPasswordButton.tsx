import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Lets any user (including Google sign-in users) set a password, so they can also sign in with any of their addresses. */
export function SetPasswordButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) { toast.error("Use at least 8 characters."); return; }
    if (pw !== pw2) { toast.error("Passwords don't match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password saved. You can now sign in with any of your addresses.");
    setPw("");
    setPw2("");
    setOpen(false);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <KeyRound className="h-4 w-4" aria-hidden /> Password
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="secure-electric secure-overlay">
          <DialogHeader>
            <DialogTitle>Set your password</DialogTitle>
            <DialogDescription>
              Sign in with your account email or any address you own here (like you@yourdomain.com), plus this password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-pw">New password</Label>
              <Input id="new-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-pw2">Repeat password</Label>
              <Input id="new-pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving…" : "Save password"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
