// تسجيل مقهى جديد: يتحقق من جوال صاحب المقهى برمز، ثم ينشئ المقهى وحسابه وقائمة وباقات مبدئية.
import { body, cleanText, fail, ok } from "@/lib/api";
import { hashPin } from "@/lib/crypto";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { verifyOtp } from "@/lib/otp";
import { setSession } from "@/lib/session";
import { createStarter } from "@/lib/starter";

const RESERVED = new Set(["cafe", "api", "admin", "me", "pay", "c", "login", "join", "najdpay"]);

type Body = { cafeName?: string; district?: string; slug?: string; ownerName?: string; phone?: string; code?: string; pin?: string };

export async function POST(req: Request) {
  const b = await body<Body>(req);
  const cafeName = cleanText(b?.cafeName, 50);
  const district = cleanText(b?.district ?? "", 60);
  const ownerName = cleanText(b?.ownerName, 40);
  const slug = (b?.slug ?? "").trim().toLowerCase();
  const phone = normalizePhone(b?.phone ?? "");
  const code = (b?.code ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).trim();
  const pin = (b?.pin ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

  if (!cafeName) return fail("اكتب اسم المقهى.");
  if (!ownerName) return fail("اكتب اسمك.");
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/.test(slug) || RESERVED.has(slug)) {
    return fail("رابط المقهى بالإنجليزي: حروف صغيرة وأرقام وشرطة، من ٣ إلى ٣٠ حرف.");
  }
  if (!phone) return fail("رقم الجوال لازم يكون سعودي ويبدأ بـ05.");
  if (!/^\d{4,8}$/.test(pin)) return fail("الرقم السري من ٤ إلى ٨ أرقام.");
  if (/^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin)) return fail("اختر رقم سري أصعب من أرقام متكررة أو متسلسلة.");
  if (await db.cafe.findUnique({ where: { slug } })) return fail("رابط المقهى مستخدم. جرّب رابط ثاني.");
  if (!/^\d{4}$/.test(code) || !(await verifyOtp(phone, code))) return fail("رمز التحقق غلط أو منتهي. اطلب رمز جديد.", 401);

  const owner = await db.$transaction(async (tx) => {
    const cafe = await tx.cafe.create({ data: { slug, name: cafeName, district: district || null } });
    await createStarter(tx, cafe.id);
    return tx.staff.create({ data: { cafeId: cafe.id, name: ownerName, phone, role: "owner", pinHash: hashPin(pin) } });
  });
  setSession("staff", owner.id);
  return ok({ slug });
}
