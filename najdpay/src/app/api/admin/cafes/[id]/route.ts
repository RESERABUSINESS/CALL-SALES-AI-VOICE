import { body, fail, ok } from "@/lib/api";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { mask, open, seal } from "@/lib/vault";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return fail("سجّل دخول المشرف أول.", 401);
  const cafe = await db.cafe.findUnique({ where: { id: params.id } });
  if (!cafe) return fail("المقهى غير موجود.", 404);
  const b = await body<{ action?: string; paymentKey?: string }>(req);

  if (b?.action === "approve" || b?.action === "set_key") {
    // مفتاح ستريم باي الخاص بحساب المقهى، ينحفظ مشفّر ويظهر مختصر بس
    const key = typeof b.paymentKey === "string" ? b.paymentKey.trim() : "";
    if (key && !/^[A-Za-z0-9_\-.:]{20,300}$/.test(key)) return fail("مفتاح ستريم باي غير صحيح. انسخه كامل من إعدادات ستريم باي.");
    if (b.action === "set_key" && !key) return fail("أدخل المفتاح السري.");
    const keyData = key ? { paymentKeyEnc: seal(env.paymentKeysSecret(), key), paymentAccount: mask(key) } : {};
    // منتجات الباقات تابعة للحساب القديم، فتنعاد تلقائي بالحساب الجديد
    if (key && key !== (cafe.paymentKeyEnc ? open(env.paymentKeysSecret(), cafe.paymentKeyEnc) : null)) {
      await db.package.updateMany({ where: { cafeId: cafe.id }, data: { spProductId: null, spProductPrice: null } });
    }
    await db.cafe.update({
      where: { id: cafe.id },
      data: b.action === "approve" ? { status: "approved", approvedAt: cafe.approvedAt ?? new Date(), ...keyData } : keyData,
    });
    return ok({ status: b.action === "approve" ? "approved" : cafe.status });
  }
  if (b?.action === "suspend") {
    await db.cafe.update({ where: { id: cafe.id }, data: { status: "suspended" } });
    return ok({ status: "suspended" });
  }
  return fail("إجراء غير معروف.");
}
