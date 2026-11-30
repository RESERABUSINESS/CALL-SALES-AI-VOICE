import { body, fail, ok } from "@/lib/api";
import { verifyPin } from "@/lib/crypto";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { setSession } from "@/lib/session";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  const b = await body<{ slug?: string; phone?: string; pin?: string }>(req);
  const phone = normalizePhone(b?.phone ?? "");
  const pin = (b?.pin ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  if (typeof b?.slug !== "string" || !phone || !/^\d{4,8}$/.test(pin)) return fail("بيانات الدخول ناقصة.");

  const cafe = await db.cafe.findUnique({ where: { slug: b.slug.trim().toLowerCase() } });
  const staff = cafe ? await db.staff.findUnique({ where: { cafeId_phone: { cafeId: cafe.id, phone } } }) : null;
  if (!staff) return fail("بيانات الدخول غير صحيحة.", 401);
  if (staff.lockedUntil && staff.lockedUntil > new Date()) return fail("الحساب مقفل مؤقتًا بسبب محاولات كثيرة. جرّب بعد ١٥ دقيقة.", 429);

  if (!verifyPin(pin, staff.pinHash)) {
    const fails = staff.failedAttempts + 1;
    await db.staff.update({
      where: { id: staff.id },
      data: fails >= MAX_FAILS ? { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MS) } : { failedAttempts: fails },
    });
    return fail("بيانات الدخول غير صحيحة.", 401);
  }
  await db.staff.update({ where: { id: staff.id }, data: { failedAttempts: 0, lockedUntil: null } });
  setSession("staff", staff.id);
  return ok({ role: staff.role });
}
