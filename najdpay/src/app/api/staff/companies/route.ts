import { body, cleanText, fail, ok, toHalalas, toInt } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";

type Body = { name?: string; contactName?: string; contactPhone?: string; dailyLimit?: number; cupPrice?: number; itemIds?: string[] };

export async function POST(req: Request) {
  const owner = await requireOwner();
  if (!owner) return fail("هذا الإجراء لصاحب المقهى فقط.", 403);
  const b = await body<Body>(req);
  const name = cleanText(b?.name, 60);
  const contactName = cleanText(b?.contactName ?? "", 40);
  const contactPhone = b?.contactPhone ? normalizePhone(b.contactPhone) : null;
  const dailyLimit = toInt(b?.dailyLimit, 1, 5);
  const cupPrice = toHalalas(b?.cupPrice, 1, 100);
  if (!name) return fail("اكتب اسم الشركة.");
  if (b?.contactPhone && !contactPhone) return fail("رقم جوال المسؤول غير صحيح.");
  if (dailyLimit === null) return fail("الحد اليومي من ١ إلى ٥ أكواب.");
  if (cupPrice === null) return fail("سعر الكوب على الشركة غير صحيح.");

  const ids = Array.isArray(b?.itemIds) ? b!.itemIds.filter((x) => typeof x === "string").slice(0, 50) : [];
  const valid = await db.menuItem.findMany({ where: { cafeId: owner.cafeId, id: { in: ids } }, select: { id: true } });
  if (!valid.length) return fail("اختر مشروب واحد على الأقل للموظفين.");

  const company = await db.company.create({
    data: {
      cafeId: owner.cafeId,
      name,
      contactName: contactName || null,
      contactPhone,
      dailyLimit,
      cupPriceHalalas: cupPrice,
      items: { create: valid.map((v) => ({ menuItemId: v.id })) },
    },
  });
  return ok({ id: company.id });
}
