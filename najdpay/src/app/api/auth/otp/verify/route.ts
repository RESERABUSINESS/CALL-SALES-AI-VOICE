import { body, cleanText, fail, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { verifyOtp } from "@/lib/otp";
import { setSession } from "@/lib/session";

export async function POST(req: Request) {
  const b = await body<{ phone?: string; code?: string; name?: string }>(req);
  const phone = normalizePhone(b?.phone ?? "");
  const code = (b?.code ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).trim();
  if (!phone || !/^\d{4}$/.test(code)) return fail("أدخل الرمز المكون من ٤ أرقام.");
  if (!(await verifyOtp(phone, code))) return fail("الرمز غلط أو منتهي. اطلب رمز جديد.", 401);

  const name = cleanText(b?.name, 40);
  const existing = await db.customer.findUnique({ where: { phone } });
  if (!existing && !name) return fail("اكتب اسمك.");
  const customer = existing
    ? name && name !== existing.name
      ? await db.customer.update({ where: { id: existing.id }, data: { name } })
      : existing
    : await db.customer.create({ data: { phone, name: name! } });

  setSession("customer", customer.id);
  return ok({ name: customer.name });
}
