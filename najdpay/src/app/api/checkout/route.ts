import { body, fail, ok } from "@/lib/api";
import { currentCustomer } from "@/lib/auth";
import { startCheckout } from "@/lib/subscriptions";

export async function POST(req: Request) {
  const customer = await currentCustomer();
  if (!customer) return fail("سجّل دخولك برقم جوالك أول.", 401);
  const b = await body<{ packageId?: string }>(req);
  if (typeof b?.packageId !== "string") return fail("اختر باقة.");
  const r = await startCheckout(customer.id, b.packageId);
  if (!r.ok) return fail(r.error);
  return ok({ redirect: r.redirect });
}
