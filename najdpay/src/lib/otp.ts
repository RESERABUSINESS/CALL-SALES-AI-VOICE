// رمز التحقق برسالة. الرمز ينحفظ مشفّر، صالح ٥ دقايق، وله ٥ محاولات.
import { db } from "./db";
import { env } from "./env";
import { hmac, randomDigits, safeEqual } from "./crypto";
import { sendSmsWith } from "./sms";
import { sendOtpAuthentica } from "./authentica";

const TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 5;

const hashCode = (phone: string, code: string) => hmac(env.sessionSecret() + "otp", `${phone}:${code}`);

async function deliver(phone: string, code: string) {
  const otp = env.otpConfig();
  if (otp) return sendOtpAuthentica(otp, phone, code);
  await sendSmsWith(env.smsConfig(), phone, `رمز نجد باي: ${code}`);
}

export async function sendOtp(phone: string): Promise<{ ok: true; devCode?: string } | { ok: false; error: string }> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await db.otpCode.count({ where: { phone, createdAt: { gte: since } } });
  if (recent >= MAX_SENDS_PER_HOUR) return { ok: false, error: "طلبت رموز كثير. جرّب بعد ساعة." };
  const code = randomDigits(4);
  await db.otpCode.create({ data: { phone, codeHash: hashCode(phone, code), expiresAt: new Date(Date.now() + TTL_MS) } });
  try {
    await deliver(phone, code);
  } catch (e) {
    console.error("sms failed", e);
    return { ok: false, error: "ما قدرنا نرسل الرسالة. جرّب بعد شوي." };
  }
  return env.otpDevEcho ? { ok: true, devCode: code } : { ok: true };
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const otp = await db.otpCode.findFirst({
    where: { phone, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.attempts >= MAX_ATTEMPTS) return false;
  if (!safeEqual(otp.codeHash, hashCode(phone, code))) {
    await db.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    return false;
  }
  // updateMany بشرط usedAt = null عشان الرمز ما ينستخدم مرتين لو وصل طلبين بنفس الوقت
  const used = await db.otpCode.updateMany({ where: { id: otp.id, usedAt: null }, data: { usedAt: new Date() } });
  return used.count === 1;
}
