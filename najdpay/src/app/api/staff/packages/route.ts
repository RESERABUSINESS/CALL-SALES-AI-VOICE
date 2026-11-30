import { body, cleanText, fail, ok, toHalalas, toInt } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const owner = await requireOwner();
  if (!owner) return fail("هذا الإجراء لصاحب المقهى فقط.", 403);
  const b = await body<{ title?: string; cups?: number; price?: number; normal?: number }>(req);
  const title = cleanText(b?.title, 30);
  const cups = toInt(b?.cups, 1, 100);
  const price = toHalalas(b?.price, 1, 5000);
  const normal = toHalalas(b?.normal, 1, 200);
  if (!title || cups === null || price === null || normal === null) return fail("تأكد من اسم الباقة وعدد الأكواب والأسعار.");
  const last = await db.package.aggregate({ where: { cafeId: owner.cafeId }, _max: { sort: true } });
  const pkg = await db.package.create({
    data: { cafeId: owner.cafeId, title, cups, priceHalalas: price, normalCupHalalas: normal, active: false, sort: (last._max.sort ?? 0) + 1 },
  });
  return ok({ package: pkg });
}
