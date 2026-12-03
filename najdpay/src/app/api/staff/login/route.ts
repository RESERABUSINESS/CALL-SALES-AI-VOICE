import { body, fail, ok } from "@/lib/api";
import { verifyPin } from "@/lib/crypto";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { setSession } from "@/lib/session";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

// الدخول برقم الجوال والرقم السري. لو نفس الرقم موظف في أكثر من مقهى، نجرب الرقم السري على كل حساب.
export async function POST(req: Request) {
  const b = await body<{ phone?: string; pin?: string }>(req);
  const phone = normalizePhone(b?.phone ?? "");
  const pin = (b?.pin ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  if (!phone) return fail("رقم الجوال لازم يكون سعودي ويبدأ بـ05.");
  if (!/^\d{4,8}$/.test(pin)) return fail("الرقم السري من 4 إلى 8 أرقام.");

  const now = new Date();
  const accounts = await db.staff.findMany({ where: { phone, active: true } });
  if (!accounts.length) return fail("رقم الجوال أو الرقم السري غير صحيح.", 401);
  const open = accounts.filter((s) => !s.lockedUntil || s.lockedUntil <= now);
  if (!open.length) return fail("الحساب مقفل مؤقتًا بسبب محاولات كثيرة. جرّب بعد 15 دقيقة.", 429);

  const match = open.find((s) => verifyPin(pin, s.pinHash));
  if (!match) {
    for (const s of open) {
      const fails = s.failedAttempts + 1;
      await db.staff.update({
        where: { id: s.id },
        data: fails >= MAX_FAILS ? { failedAttempts: 0, lockedUntil: new Date(now.getTime() + LOCK_MS) } : { failedAttempts: fails },
      });
    }
    return fail("رقم الجوال أو الرقم السري غير صحيح.", 401);
  }
  await db.staff.update({ where: { id: match.id }, data: { failedAttempts: 0, lockedUntil: null } });
  setSession("staff", match.id);
  return ok({ role: match.role });
}
