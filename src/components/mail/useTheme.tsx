import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LIGHT_CLASS, THEME_KEY, parseTheme, resolveTheme, type ThemePref } from "@/lib/theme";

const Ctx = createContext<{ pref: ThemePref; setPref: (p: ThemePref) => void }>({ pref: "dark", setPref: () => {} });

/** Mounted only by the signed-in layout; removes light mode when the user leaves it. */
export function ThemeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>("dark");

  useEffect(() => {
    setPrefState(parseTheme(localStorage.getItem(THEME_KEY)));
    supabase.from("profiles").select("theme").eq("id", userId).maybeSingle().then(({ data }) => {
      if (data?.theme) { const p = parseTheme(data.theme); setPrefState(p); localStorage.setItem(THEME_KEY, p); }
    });
  }, [userId]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => document.documentElement.classList.toggle(LIGHT_CLASS, resolveTheme(pref, mq.matches, true) === "light");
    apply();
    mq.addEventListener("change", apply);
    return () => { mq.removeEventListener("change", apply); document.documentElement.classList.remove(LIGHT_CLASS); };
  }, [pref]);

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    localStorage.setItem(THEME_KEY, p);
    void supabase.from("profiles").update({ theme: p }).eq("id", userId).then(({ error }) => { if (error) console.error("Could not save appearance", error.message); });
  }, [userId]);

  return <Ctx.Provider value={{ pref, setPref }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

const OPTIONS: { v: ThemePref; label: string; Icon: typeof Sun }[] = [
  { v: "light", label: "Light", Icon: Sun },
  { v: "dark", label: "Dark", Icon: Moon },
  { v: "system", label: "Device", Icon: Monitor },
];

export function ThemeSwitch({ className = "" }: { className?: string }) {
  const { pref, setPref } = useTheme();
  return (
    <div role="radiogroup" aria-label="Appearance" className={`grid grid-cols-3 gap-1 rounded-lg border border-border bg-background/60 p-1 ${className}`}>
      {OPTIONS.map(({ v, label, Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={pref === v} onClick={() => setPref(v)}
          className={`flex min-h-9 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${pref === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
