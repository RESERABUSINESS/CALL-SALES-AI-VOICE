// موقع المقهى: نقبل روابط قوقل ماب بس، أو إحداثيات من الجهاز.
const HOSTS = new Set(["maps.google.com", "www.google.com", "google.com", "maps.app.goo.gl", "goo.gl", "www.google.com.sa", "google.com.sa"]);

export function cleanMapsUrl(v: unknown): string | null | "bad" {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v !== "string" || v.length > 500) return "bad";
  let u: URL;
  try { u = new URL(v.trim()); } catch { return "bad"; }
  if (u.protocol !== "https:" || !HOSTS.has(u.hostname)) return "bad";
  if ((u.hostname.endsWith("google.com") || u.hostname.endsWith("google.com.sa")) && !u.hostname.startsWith("maps.") && !u.pathname.startsWith("/maps")) return "bad";
  if (u.hostname === "goo.gl" && !u.pathname.startsWith("/maps")) return "bad";
  return u.toString();
}

export function cleanCoord(lat: unknown, lng: unknown): { lat: number; lng: number } | null | "bad" {
  if (lat == null && lng == null) return null;
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return "bad";
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}

// رابط الخريطة اللي يطلع للعميل
export function mapLink(c: { mapsUrl: string | null; lat: number | null; lng: number | null }): string | null {
  if (c.mapsUrl) return c.mapsUrl;
  if (c.lat != null && c.lng != null) return `https://www.google.com/maps?q=${c.lat},${c.lng}`;
  return null;
}
