import { body, cleanText, fail, ok, toHalalas } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const owner = await requireOwner();
  if (!owner) return fail("هذا الإجراء لصاحب المقهى فقط.", 403);
  const b = await body<{ name?: string; price?: number; surcharge?: number }>(req);
  const name = cleanText(b?.name, 40);
  const price = toHalalas(b?.price, 1, 200);
  const surcharge = toHalalas(b?.surcharge ?? 0, 0, 100);
  if (!name) return fail("اكتب اسم المشروب.");
  if (price === null) return fail("السعر لازم يكون بين ١ و٢٠٠ ريال.");
  if (surcharge === null) return fail("الفرق لازم يكون بين صفر و١٠٠ ريال.");
  const dup = await db.menuItem.findUnique({ where: { cafeId_name: { cafeId: owner.cafeId, name } } });
  if (dup) return fail("المشروب موجود في القائمة.");
  const last = await db.menuItem.aggregate({ where: { cafeId: owner.cafeId }, _max: { sort: true } });
  const item = await db.menuItem.create({
    data: { cafeId: owner.cafeId, name, priceHalalas: price, surchargeHalalas: surcharge, custom: true, sort: (last._max.sort ?? 0) + 1 },
  });
  return ok({ item });
}
