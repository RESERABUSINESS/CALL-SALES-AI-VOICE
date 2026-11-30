import { body, fail, ok } from "@/lib/api";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { mask, seal } from "@/lib/vault";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return fail("سجّل دخول المشرف أول.", 401);
  const cafe = await db.cafe.findUnique({ where: { id: params.id } });
  if (!cafe) return fail("المقهى غير موجود.", 404);
  const b = await body<{ action?: string; paymentKey?: string }>(req);

  if (b?.action === "approve" || b?.action === "set_key") {
    // المفتاح السري لحساب المقهى في بوابة الدفع، ينحفظ مشفّر ويظهر مختصر بس
    const key = typeof b.paymentKey === "string" ? b.paymentKey.trim() : "";
    if (key && !/^sk_(test|live)_[A-Za-z0-9]{10,100}$/.test(key)) return fail("المفتاح السري لازم يبدأ بـ sk_test_ أو sk_live_.");
    if (b.action === "set_key" && !key) return fail("أدخل المفتاح السري.");
    const keyData = key ? { paymentKeyEnc: seal(env.paymentKeysSecret(), key), paymentAccount: mask(key) } : {};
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
