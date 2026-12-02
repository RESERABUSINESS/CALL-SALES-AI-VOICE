import type { SmsConfig } from "./sms";

// إعدادات التشغيل. في الإنتاج لازم تكون الأسرار موجودة، وإلا يوقف التطبيق بدل ما يشتغل بأسرار ضعيفة.

const isProd = process.env.NODE_ENV === "production";

function secret(name: string): string {
  const v = process.env[name];
  if (v && v.length >= 32) return v;
  if (isProd) throw new Error(`${name} لازم يكون ٣٢ حرف أو أكثر في الإنتاج`);
  return `dev-only-${name}-not-for-production-use-000000`;
}

export const env = {
  isProd,
  sessionSecret: () => secret("SESSION_SECRET"),
  codeSecret: () => secret("CODE_SECRET"),
  // mock = صفحة دفع تجريبية، streampay = ستريم باي على حساب كل مقهى
  paymentsProvider: (process.env.PAYMENTS_PROVIDER === "streampay" ? "streampay" : "mock") as "mock" | "streampay",
  // الرسائل: taqnyat لو فيه TAQNYAT_TOKEN و SMS_SENDER، وإلا تنطبع في سجل الخادم
  smsConfig: (): SmsConfig => {
    const token = process.env.TAQNYAT_TOKEN, sender = process.env.SMS_SENDER;
    if (process.env.SMS_PROVIDER === "taqnyat" && token && sender) return { provider: "taqnyat", token, sender };
    return { provider: "console" };
  },
  // توصيل رمز التحقق: authentica (رسائل أو واتساب) لو مفتاحها موجود، وإلا نفس مزود الرسائل
  otpConfig: (): { provider: "authentica"; apiKey: string; method: "sms" | "whatsapp"; templateId?: number } | null => {
    const apiKey = process.env.AUTHENTICA_API_KEY;
    if (process.env.OTP_PROVIDER !== "authentica" || !apiKey) return null;
    const t = Number(process.env.AUTHENTICA_TEMPLATE_ID);
    return { provider: "authentica", apiKey, method: process.env.AUTHENTICA_METHOD === "whatsapp" ? "whatsapp" : "sms", templateId: Number.isInteger(t) && t > 0 ? t : undefined };
  },
  // المفتاح الرئيسي لتشفير مفاتيح الدفع الخاصة بالمقاهي
  paymentKeysSecret: () => secret("PAYMENT_KEYS_SECRET"),
  // نسخة تجريبية منشورة: الدفع وهمي ورمز التحقق يطلع على الشاشة، مع شريط واضح أعلى الصفحة
  demoMode: process.env.DEMO_MODE === "1",
  // الدفع الوهمي مسموح بس في التطوير أو النسخة التجريبية. في الإنتاج الحقيقي ينقفل حتى لو نسينا PAYMENTS_PROVIDER
  mockPayAllowed: !isProd || process.env.DEMO_MODE === "1",
  otpDevEcho: (!isProd || process.env.DEMO_MODE === "1") && process.env.OTP_DEV_ECHO === "1",
  // كلمة مرور لوحة المشرف (٢٠ حرف أو أكثر). بدونها لوحة المشرف مقفلة.
  adminPassword: (): string | null => {
    const v = process.env.ADMIN_PASSWORD;
    return v && v.length >= 20 ? v : null;
  },
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
};
