/** Display helpers for Maps. Units follow the visitor's locale (feet/miles in the US). */
const IMPERIAL_REGIONS = new Set(["US", "LR", "MM", "GB"]);

export function usesImperial(): boolean {
  if (typeof navigator === "undefined") return true;
  const lang = navigator.language || "en-US";
  const region = (() => { try { return new Intl.Locale(lang).maximize().region; } catch { return lang.split("-")[1]; } })();
  return IMPERIAL_REGIONS.has((region ?? "US").toUpperCase());
}

export function fmtDist(m: number, imperial = usesImperial()): string {
  if (imperial) {
    const ft = m * 3.28084;
    if (ft < 1000) return `${Math.max(10, Math.round(ft / 10) * 10)} ft`;
    const mi = m / 1609.34;
    return `${mi.toFixed(mi < 10 ? 1 : 0)} mi`;
  }
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

export function fmtDur(s: number): string {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
}

export function arrivalTime(s: number): string {
  return new Date(Date.now() + s * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** Link that opens the phone's own map app with directions to a place. */
export function nativeMapsUrl(lat: number, lng: number, label?: string): string {
  const ios = typeof navigator !== "undefined" && /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;
  if (ios) return `https://maps.apple.com/?daddr=${lat},${lng}${label ? `&q=${encodeURIComponent(label)}` : ""}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function nativeMapsName(): string {
  const ios = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
  return ios ? "Apple Maps" : "Google Maps";
}

/** Metres between two [lng, lat] points. */
export function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b[1] - a[1]) * r, dLng = (b[0] - a[0]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

const RECENT_KEY = "3bi-maps-recent";
export type RecentPlace = { name: string; detail: string; lat: number; lng: number };
export function readRecent(): RecentPlace[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").slice(0, 6); } catch { return []; }
}
export function pushRecent(p: RecentPlace) {
  try {
    const list = [p, ...readRecent().filter((x) => !(x.lat === p.lat && x.lng === p.lng))].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch { /* storage unavailable */ }
}
export function clearRecent() { try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ } }
