// إيقاف باريستا أو تغيير رقمه السري. صاحب المقهى ما يوقف نفسه.
import { body, fail, ok } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { hashPin, weakPin } from "@/lib/crypto";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const owner = await requireOwner();
  if (!owner) return fail("لصاحب المقهى بس.", 403);
  const s = await db.staff.findUnique({ where: { id: params.id } });
  if (!s || s.cafeId !== owner.cafeId) return fail("الموظف غير موجود.", 404);
  if (s.role === "owner") return fail("ما تقدر تعدّل حساب صاحب المقهى من هنا.");
  const b = await body<{ active?: boolean; pin?: string }>(req);
  if (typeof b?.active === "boolean") {
    await db.staff.update({ where: { id: s.id }, data: { active: b.active } });
    return ok();
  }
  const pin = (b?.pin ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  if (!/^\d{4,8}$/.test(pin)) return fail("الرقم السري من 4 إلى 8 أرقام.");
  if (weakPin(pin)) return fail("اختر رقم سري أصعب من أرقام متكررة أو متسلسلة.");
  await db.staff.update({ where: { id: s.id }, data: { pinHash: hashPin(pin), failedAttempts: 0, lockedUntil: null } });
  return ok();
}
