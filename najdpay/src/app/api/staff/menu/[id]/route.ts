import { body, fail, ok, toHalalas } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";

async function ownItem(id: string) {
  const owner = await requireOwner();
  if (!owner) return null;
  const item = await db.menuItem.findUnique({ where: { id } });
  return item && item.cafeId === owner.cafeId ? item : null;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const item = await ownItem(params.id);
  if (!item) return fail("المشروب غير موجود أو ما عندك صلاحية.", 403);
  const b = await body<{ price?: number; surcharge?: number }>(req);
  const data: { priceHalalas?: number; surchargeHalalas?: number } = {};
  if (b?.price !== undefined) {
    const v = toHalalas(b.price, 1, 200);
    if (v === null) return fail("السعر لازم يكون بين 1 و200 ريال.");
    data.priceHalalas = v;
  }
  if (b?.surcharge !== undefined) {
    const v = toHalalas(b.surcharge, 0, 100);
    if (v === null) return fail("الفرق لازم يكون بين صفر و100 ريال.");
    data.surchargeHalalas = v;
  }
  const updated = await db.menuItem.update({ where: { id: item.id }, data });
  return ok({ item: updated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const item = await ownItem(params.id);
  if (!item) return fail("المشروب غير موجود أو ما عندك صلاحية.", 403);
  // الاشتراكات المدفوعة محفوظ فيها نسخة من المشروبات، فالحذف ما يأثر عليها
  await db.menuItem.delete({ where: { id: item.id } });
  return ok();
}
