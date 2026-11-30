import { body, cleanText, fail, ok, toHalalas, toInt } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";

type Patch = { title?: string; cups?: number; price?: number; normal?: number; active?: boolean; itemIds?: string[] };

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const owner = await requireOwner();
  if (!owner) return fail("هذا الإجراء لصاحب المقهى فقط.", 403);
  const pkg = await db.package.findUnique({ where: { id: params.id }, include: { items: true } });
  if (!pkg || pkg.cafeId !== owner.cafeId) return fail("الباقة غير موجودة.", 404);
  const b = await body<Patch>(req);
  if (!b) return fail("طلب غير صحيح.");

  const data: { title?: string; cups?: number; priceHalalas?: number; normalCupHalalas?: number; active?: boolean } = {};
  if (b.title !== undefined) { const v = cleanText(b.title, 30); if (!v) return fail("اسم الباقة غير صحيح."); data.title = v; }
  if (b.cups !== undefined) { const v = toInt(b.cups, 1, 100); if (v === null) return fail("عدد الأكواب بين ١ و١٠٠."); data.cups = v; }
  if (b.price !== undefined) { const v = toHalalas(b.price, 1, 5000); if (v === null) return fail("سعر الباقة غير صحيح."); data.priceHalalas = v; }
  if (b.normal !== undefined) { const v = toHalalas(b.normal, 1, 200); if (v === null) return fail("سعر الكوب العادي غير صحيح."); data.normalCupHalalas = v; }
  if (b.active !== undefined) data.active = !!b.active;

  let itemIds: string[] | null = null;
  if (b.itemIds !== undefined) {
    if (!Array.isArray(b.itemIds) || b.itemIds.length > 50) return fail("قائمة المشروبات غير صحيحة.");
    const valid = await db.menuItem.findMany({ where: { cafeId: owner.cafeId, id: { in: b.itemIds.filter((x) => typeof x === "string") } } });
    itemIds = valid.map((v) => v.id);
  }
  const finalCount = itemIds ? itemIds.length : pkg.items.length;
  if ((data.active ?? pkg.active) && finalCount === 0) return fail("اختر مشروب واحد على الأقل قبل ما تفعّل الباقة.");

  // التعديل يطبق على الاشتراكات الجديدة بس. المدفوعة محفوظة بنسختها.
  await db.$transaction(async (tx) => {
    await tx.package.update({ where: { id: pkg.id }, data });
    if (itemIds) {
      await tx.packageItem.deleteMany({ where: { packageId: pkg.id } });
      if (itemIds.length) await tx.packageItem.createMany({ data: itemIds.map((menuItemId) => ({ packageId: pkg.id, menuItemId })) });
    }
  });
  return ok();
}
