export type ThemePref = "light" | "dark" | "system";
export const THEME_KEY = "3bi-theme";
export const LIGHT_CLASS = "app-light";

export function parseTheme(v: unknown): ThemePref {
  return v === "light" || v === "system" ? v : "dark";
}

/** Light mode exists only inside the signed-in workspace; public pages are always dark. */
export function resolveTheme(pref: ThemePref, prefersLight: boolean, signedInArea: boolean): "light" | "dark" {
  if (!signedInArea) return "dark";
  if (pref === "system") return prefersLight ? "light" : "dark";
  return pref;
}
