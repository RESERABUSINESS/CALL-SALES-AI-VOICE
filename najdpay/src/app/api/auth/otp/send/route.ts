import { body, fail, ok } from "@/lib/api";
import { normalizePhone } from "@/lib/format";
import { sendOtp } from "@/lib/otp";

export async function POST(req: Request) {
  const b = await body<{ phone?: string }>(req);
  const phone = normalizePhone(b?.phone ?? "");
  if (!phone) return fail("رقم الجوال لازم يكون سعودي ويبدأ بـ05.");
  const r = await sendOtp(phone);
  if (!r.ok) return fail(r.error, 429);
  return ok({ phone, devCode: r.devCode, via: r.via });
}
