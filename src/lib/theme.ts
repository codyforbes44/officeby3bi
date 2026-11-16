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

export type DensityPref = "compact" | "comfortable" | "expanded";
export const DENSITY_KEY = "3bi-density";
export function parseDensity(v: unknown): DensityPref {
  return v === "comfortable" || v === "expanded" ? v : "compact";
}
/** Reading-view body text scale per density (compact = current look). */
export const READER_TEXT: Record<DensityPref, { size: number; lineHeight: number }> = {
  compact: { size: 14, lineHeight: 1.625 },
  comfortable: { size: 16, lineHeight: 1.75 },
  expanded: { size: 18, lineHeight: 1.9 },
};
