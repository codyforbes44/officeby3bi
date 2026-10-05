import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { submitInquiry } from "@/lib/inquiry.functions";

export function InquiryForm({ source = "integrations" }: { source?: "integrations" | "contact" } = {}) {
  const c = source === "contact";
  const send = useServerFn(submitInquiry);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErr(null);
    setState("busy");
    try {
      const company = String(f.get("company") || "");
      await send({ data: {
        name: String(f.get("name") || ""), email: String(f.get("email") || ""),
        message: String(f.get("message") || ""), website: String(f.get("website") || ""), source,
        ...(company ? { company } : {}),
      } });
      setState("done");
    } catch (x: any) {
      setErr(x?.message?.includes("[") ? "Please check your name, email and message (at least 10 characters)." : x?.message ?? "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "done")
    return (
      <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm" role="status">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div><p className="font-medium">Message sent — it's in our inbox.</p><p className="mt-1 text-muted-foreground">Thanks{c ? "" : " for the request"}. We'll reply to the email you gave us, usually within one business day.</p><button type="button" className="mt-2 text-primary underline-offset-4 hover:underline" onClick={() => setState("idle")}>Send another</button></div>
      </div>
    );

  return (
    <form id="request" onSubmit={onSubmit} className="grid gap-3 rounded-lg border border-primary/20 bg-card/90 p-4 shadow-[var(--shadow-glow)] sm:grid-cols-2">
      <div className="grid gap-1.5"><Label htmlFor="iq-name">Name</Label><Input id="iq-name" name="name" required maxLength={120} autoComplete="name" /></div>
      <div className="grid gap-1.5"><Label htmlFor="iq-email">Email</Label><Input id="iq-email" name="email" type="email" required maxLength={254} autoComplete="email" /></div>
      <div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="iq-company">Business (optional)</Label><Input id="iq-company" name="company" maxLength={160} autoComplete="organization" /></div>
      <div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="iq-msg">{c ? "Message" : "What do you need?"}</Label><Textarea id="iq-msg" name="message" required minLength={10} maxLength={4000} rows={4} placeholder={c ? "How can we help?" : "e.g. Webhooks for new bookings, or Drive access from my AI assistant"} /></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {err && <p className="text-sm text-destructive sm:col-span-2" role="alert">{err}</p>}
      <div className="sm:col-span-2"><Button type="submit" disabled={state === "busy"}>{state === "busy" ? "Sending…" : (c ? "Send message" : "Send request")}</Button></div>
    </form>
  );
}
