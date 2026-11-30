import { body, cleanText, fail, ok, toHalalas, toInt } from "@/lib/api";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { ownCompany } from "@/lib/ownCompany";

type Patch = { name?: string; contactName?: string; contactPhone?: string; dailyLimit?: number; cupPrice?: number; status?: string; itemIds?: string[] };

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const own = await ownCompany(params.id);
  if (!own) return fail("الشركة غير موجودة أو ما عندك صلاحية.", 404);
  const b = await body<Patch>(req);
  if (!b) return fail("طلب غير صحيح.");

  const data: { name?: string; contactName?: string | null; contactPhone?: string | null; dailyLimit?: number; cupPriceHalalas?: number; status?: string } = {};
  if (b.name !== undefined) { const v = cleanText(b.name, 60); if (!v) return fail("اسم الشركة غير صحيح."); data.name = v; }
  if (b.contactName !== undefined) data.contactName = cleanText(b.contactName, 40) || null;
  if (b.contactPhone !== undefined) {
    if (!b.contactPhone) data.contactPhone = null;
    else { const v = normalizePhone(b.contactPhone); if (!v) return fail("رقم جوال المسؤول غير صحيح."); data.contactPhone = v; }
  }
  if (b.dailyLimit !== undefined) { const v = toInt(b.dailyLimit, 1, 5); if (v === null) return fail("الحد اليومي من ١ إلى ٥ أكواب."); data.dailyLimit = v; }
  if (b.cupPrice !== undefined) { const v = toHalalas(b.cupPrice, 1, 100); if (v === null) return fail("سعر الكوب غير صحيح."); data.cupPriceHalalas = v; }
  if (b.status !== undefined) { if (b.status !== "active" && b.status !== "paused") return fail("حالة غير صحيحة."); data.status = b.status; }

  let itemIds: string[] | null = null;
  if (b.itemIds !== undefined) {
    if (!Array.isArray(b.itemIds)) return fail("قائمة المشروبات غير صحيحة.");
    const valid = await db.menuItem.findMany({ where: { cafeId: own.company.cafeId, id: { in: b.itemIds.filter((x) => typeof x === "string").slice(0, 50) } }, select: { id: true } });
    if (!valid.length) return fail("اختر مشروب واحد على الأقل للموظفين.");
    itemIds = valid.map((v) => v.id);
  }

  await db.$transaction(async (tx) => {
    await tx.company.update({ where: { id: own.company.id }, data });
    if (itemIds) {
      await tx.companyItem.deleteMany({ where: { companyId: own.company.id } });
      await tx.companyItem.createMany({ data: itemIds.map((menuItemId) => ({ companyId: own.company.id, menuItemId })) });
    }
  });
  return ok();
}
