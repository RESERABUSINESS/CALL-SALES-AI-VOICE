import { body, fail, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { verifyOtp } from "@/lib/otp";
import { setSession } from "@/lib/session";

export async function POST(req: Request) {
  const b = await body<{ phone?: string; code?: string }>(req);
  const phone = normalizePhone(b?.phone ?? "");
  const code = (b?.code ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).trim();
  if (!phone || !/^\d{4}$/.test(code)) return fail("أدخل الرمز المكون من 4 أرقام.");
  if (!(await verifyOtp(phone, code))) return fail("الرمز غلط أو منتهي. اطلب رمز جديد.", 401);

  // حساب جديد ينفتح هنا، والاسم يتسجل في الخطوة الجاية
  const customer = await db.customer.upsert({ where: { phone }, update: {}, create: { phone, name: "" } });
  setSession("customer", customer.id);
  return ok({ needsName: !customer.name });
}
