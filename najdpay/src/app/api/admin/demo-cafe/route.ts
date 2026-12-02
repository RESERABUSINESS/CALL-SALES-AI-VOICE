// حذف المقهى التجريبي «المركاز» وكل اللي تابع له. ينفع بعد ما يطفى الوضع التجريبي.
import { fail, ok } from "@/lib/api";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export async function DELETE() {
  if (!isAdmin()) return fail("سجّل دخول المشرف أول.", 401);
  if ((await getSettings()).demoMode) return fail("طفّ الوضع التجريبي أول، بعدين احذف المقهى التجريبي.");
  await db.subscription.deleteMany({ where: { cafe: { slug: "almarkaz" } } });
  const r = await db.cafe.deleteMany({ where: { slug: "almarkaz" } });
  return ok({ deleted: r.count });
}
