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
  // mock = صفحة دفع تجريبية، moyasar = بوابة ميسر (لسا ما تفعّلت)
  paymentsProvider: (process.env.PAYMENTS_PROVIDER ?? "mock") as "mock" | "moyasar",
  // console = يطبع الرمز في سجل الخادم، ولو OTP_DEV_ECHO=1 يرجّعه للواجهة (للتطوير فقط)
  smsProvider: (process.env.SMS_PROVIDER ?? "console") as "console",
  // نسخة تجريبية منشورة: الدفع وهمي ورمز التحقق يطلع على الشاشة، مع شريط واضح أعلى الصفحة
  demoMode: process.env.DEMO_MODE === "1",
  otpDevEcho: (!isProd || process.env.DEMO_MODE === "1") && process.env.OTP_DEV_ECHO === "1",
  // كلمة مرور لوحة المشرف (٢٠ حرف أو أكثر). بدونها لوحة المشرف مقفلة.
  adminPassword: (): string | null => {
    const v = process.env.ADMIN_PASSWORD;
    return v && v.length >= 20 ? v : null;
  },
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
};
