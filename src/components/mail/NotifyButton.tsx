import { Bell, BellOff } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function NotifyButton({ className }: { className?: string }) {
  const [state, setState] = useState<"unsupported" | "on" | "off" | "blocked">("unsupported");
  const refresh = () => {
    if (!("Notification" in window)) return setState("unsupported");
    if (Notification.permission === "denied") return setState("blocked");
    setState(Notification.permission === "granted" && localStorage.getItem("3bi-notify") !== "off" ? "on" : "off");
  };
  useEffect(refresh, []);
  if (state === "unsupported") return null;

  const click = async () => {
    if (state === "blocked") {
      toast("Notifications are blocked", { description: "Allow them for this site in your browser settings." });
      return;
    }
    if (state === "on") {
      localStorage.setItem("3bi-notify", "off");
      toast("Email notifications off");
    } else {
      const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (p === "granted") {
        localStorage.removeItem("3bi-notify");
        toast("Email notifications on", { description: "You'll be alerted when new mail arrives." });
      }
    }
    refresh();
  };
  const Icon = state === "on" ? Bell : BellOff;
  return (
    <button type="button" onClick={click} className={className} aria-pressed={state === "on"}>
      <Icon className="h-4 w-4" aria-hidden /> {state === "on" ? "Notifications on" : "Turn on notifications"}
    </button>
  );
}
