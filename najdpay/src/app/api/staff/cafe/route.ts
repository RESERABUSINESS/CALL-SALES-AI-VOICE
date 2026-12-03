// بيانات المقهى اللي يعدّلها صاحبه: الحي والموقع.
import { body, cleanText, fail, ok } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { cleanCoord, cleanMapsUrl } from "@/lib/location";

export async function PATCH(req: Request) {
  const owner = await requireOwner();
  if (!owner) return fail("لصاحب المقهى بس.", 403);
  const b = await body<{ district?: string; mapsUrl?: string | null; lat?: number | null; lng?: number | null }>(req);
  if (!b) return fail("طلب غير صحيح.");
  const data: { district?: string | null; mapsUrl?: string | null; lat?: number | null; lng?: number | null } = {};
  if ("district" in b) data.district = cleanText(b.district ?? "", 60) || null;
  if ("mapsUrl" in b) {
    const u = cleanMapsUrl(b.mapsUrl);
    if (u === "bad") return fail("الرابط لازم يكون من قوقل ماب (يبدأ بـ https://maps.app.goo.gl أو https://www.google.com/maps).");
    data.mapsUrl = u;
  }
  if ("lat" in b || "lng" in b) {
    const c = cleanCoord(b.lat, b.lng);
    if (c === "bad") return fail("الإحداثيات غير صحيحة.");
    data.lat = c?.lat ?? null;
    data.lng = c?.lng ?? null;
  }
  await db.cafe.update({ where: { id: owner.cafeId }, data });
  return ok();
}
