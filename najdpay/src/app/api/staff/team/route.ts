// صاحب المقهى يضيف باريستا: اسم ورقم جوال ورقم سري.
import { body, cleanText, fail, ok } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { hashPin, weakPin } from "@/lib/crypto";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";

const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

export async function POST(req: Request) {
  const owner = await requireOwner();
  if (!owner) return fail("لصاحب المقهى بس.", 403);
  const b = await body<{ name?: string; phone?: string; pin?: string }>(req);
  const name = cleanText(b?.name, 40);
  const phone = normalizePhone(b?.phone ?? "");
  const pin = toLatin(b?.pin ?? "");
  if (!name) return fail("اكتب اسم الموظف.");
  if (!phone) return fail("رقم الجوال لازم يكون سعودي ويبدأ بـ05.");
  if (!/^\d{4,8}$/.test(pin)) return fail("الرقم السري من 4 إلى 8 أرقام.");
  if (weakPin(pin)) return fail("اختر رقم سري أصعب من أرقام متكررة أو متسلسلة.");
  if ((await db.staff.count({ where: { cafeId: owner.cafeId } })) >= 30) return fail("وصلت الحد (30 موظف).");
  const exists = await db.staff.findUnique({ where: { cafeId_phone: { cafeId: owner.cafeId, phone } } });
  if (exists?.active) return fail("هذا الرقم مضاف من قبل.");
  if (exists) {
    // موظف موقوف ورجع: نفعّله برقم سري جديد
    await db.staff.update({ where: { id: exists.id }, data: { name, pinHash: hashPin(pin), active: true, failedAttempts: 0, lockedUntil: null } });
  } else {
    await db.staff.create({ data: { cafeId: owner.cafeId, name, phone, role: "barista", pinHash: hashPin(pin) } });
  }
  return ok();
}
