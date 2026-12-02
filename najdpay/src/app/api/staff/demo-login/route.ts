// دخول تجريبي بدون رقم سري: يشتغل بس في وضع النسخة التجريبية، وبس لحسابات المقهى التجريبي.
import { body, fail, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { setSession } from "@/lib/session";

export async function POST(req: Request) {
  if (!(await getSettings()).demoMode) return fail("غير متاح.", 404);
  const b = await body<{ role?: string }>(req);
  const role = b?.role === "owner" ? "owner" : b?.role === "barista" ? "barista" : null;
  if (!role) return fail("اختر الدور.");
  const cafe = await db.cafe.findUnique({ where: { slug: "almarkaz" } });
  const staff = cafe ? await db.staff.findFirst({ where: { cafeId: cafe.id, role } }) : null;
  if (!staff) return fail("المقهى التجريبي غير موجود.", 404);
  await db.staff.update({ where: { id: staff.id }, data: { failedAttempts: 0, lockedUntil: null } });
  setSession("staff", staff.id);
  return ok({ role });
}
