import { body, fail, ok } from "@/lib/api";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return fail("سجّل دخول المشرف أول.", 401);
  const cafe = await db.cafe.findUnique({ where: { id: params.id } });
  if (!cafe) return fail("المقهى غير موجود.", 404);
  const b = await body<{ action?: string; paymentAccount?: string }>(req);

  if (b?.action === "approve") {
    const account = typeof b.paymentAccount === "string" ? b.paymentAccount.trim() : "";
    if (account && !/^[A-Za-z0-9_\-:.]{3,80}$/.test(account)) return fail("رقم حساب الدفع غير صحيح.");
    await db.cafe.update({
      where: { id: cafe.id },
      data: { status: "approved", approvedAt: cafe.approvedAt ?? new Date(), paymentAccount: account || cafe.paymentAccount },
    });
    return ok({ status: "approved" });
  }
  if (b?.action === "suspend") {
    await db.cafe.update({ where: { id: cafe.id }, data: { status: "suspended" } });
    return ok({ status: "suspended" });
  }
  return fail("إجراء غير معروف.");
}
