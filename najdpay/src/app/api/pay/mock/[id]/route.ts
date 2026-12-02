// صفحة الدفع التجريبية فقط. تنقفل تلقائيًا لما يكون مزود الدفع غير mock.
import { body, fail, ok } from "@/lib/api";
import { currentCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { markPaymentFailed, markPaymentPaid } from "@/lib/subscriptions";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  if (env.paymentsProvider !== "mock" || !(await getSettings()).mockPayAllowed) return fail("غير متاح.", 404);
  const customer = await currentCustomer();
  if (!customer) return fail("سجّل دخولك أول.", 401);
  const payment = await db.payment.findUnique({ where: { id: params.id }, include: { subscription: true } });
  if (!payment || payment.subscription.customerId !== customer.id) return fail("الدفع غير موجود.", 404);
  const b = await body<{ result?: string }>(req);
  if (b?.result === "failed") {
    await markPaymentFailed(payment.id);
    return ok({ status: "failed" });
  }
  const sub = await markPaymentPaid(payment.id, `mock_${Date.now()}`);
  if (!sub) return fail("الدفع تم من قبل أو انلغى.");
  return ok({ status: "paid" });
}
