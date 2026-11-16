import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Monitor, Moon, Sun, Rows2, Rows3, Rows4 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DENSITY_KEY, LIGHT_CLASS, THEME_KEY, parseDensity, parseTheme, resolveTheme, type DensityPref, type ThemePref } from "@/lib/theme";

const Ctx = createContext<{ pref: ThemePref; setPref: (p: ThemePref) => void; density: DensityPref; setDensity: (d: DensityPref) => void }>({ pref: "dark", setPref: () => {}, density: "compact", setDensity: () => {} });

/** Mounted only by the signed-in layout; removes light mode when the user leaves it. */
export function ThemeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>("dark");
  const [density, setDensityState] = useState<DensityPref>("compact");

  useEffect(() => {
    setPrefState(parseTheme(localStorage.getItem(THEME_KEY)));
    setDensityState(parseDensity(localStorage.getItem(DENSITY_KEY)));
    supabase.from("profiles").select("theme, density").eq("id", userId).maybeSingle().then(({ data }) => {
      if (data?.theme) { const p = parseTheme(data.theme); setPrefState(p); localStorage.setItem(THEME_KEY, p); }
      if (data?.density) { const d = parseDensity(data.density); setDensityState(d); localStorage.setItem(DENSITY_KEY, d); }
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

  useEffect(() => {
    document.documentElement.dataset["density"] = density;
    return () => { delete document.documentElement.dataset["density"]; };
  }, [density]);

  const setDensity = useCallback((d: DensityPref) => {
    setDensityState(d);
    localStorage.setItem(DENSITY_KEY, d);
    void supabase.from("profiles").update({ density: d }).eq("id", userId).then(({ error }) => { if (error) console.error("Could not save density", error.message); });
  }, [userId]);

  return <Ctx.Provider value={{ pref, setPref, density, setDensity }}>{children}</Ctx.Provider>;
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

const DENSITIES: { v: DensityPref; label: string; Icon: typeof Sun }[] = [
  { v: "compact", label: "Compact", Icon: Rows4 },
  { v: "comfortable", label: "Comfy", Icon: Rows3 },
  { v: "expanded", label: "Expanded", Icon: Rows2 },
];

export function DensitySwitch({ className = "" }: { className?: string }) {
  const { density, setDensity } = useTheme();
  return (
    <div role="radiogroup" aria-label="View density" className={`grid grid-cols-3 gap-1 rounded-lg border border-border bg-background/60 p-1 ${className}`}>
      {DENSITIES.map(({ v, label, Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={density === v} aria-label={v === "comfortable" ? "Comfortable" : label} onClick={() => setDensity(v)}
          className={`flex min-h-9 items-center justify-center gap-1 rounded-md text-xs font-medium transition-colors ${density === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
