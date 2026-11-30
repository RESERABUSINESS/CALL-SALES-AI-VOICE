import { body, fail, ok } from "@/lib/api";
import { currentCustomer } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const customer = await currentCustomer();
  if (!customer) return fail("سجّل دخولك أول.", 401);
  const b = await body<{ autoRenew?: boolean }>(req);
  if (typeof b?.autoRenew !== "boolean") return fail("طلب غير صحيح.");
  const r = await db.subscription.updateMany({ where: { id: params.id, customerId: customer.id }, data: { autoRenew: b.autoRenew } });
  if (r.count !== 1) return fail("الاشتراك غير موجود.", 404);
  return ok({ autoRenew: b.autoRenew });
}
