// Authentica (authentica.sa): توصيل رمز التحقق بالرسائل أو الواتساب.
// نجد باي يولّد الرمز ويتحقق منه بنفسه (مشفّر، 5 محاولات، 5 رسائل بالساعة)، وAuthentica توصله بس عبر حقل otp.
// التوثيق: https://docs.authentica.sa/api-reference/otp-verification/send-otp
import { toInternational } from "./sms";

export const AUTHENTICA_URL = "https://api.authentica.sa/api/v2/send-otp";

export type AuthenticaConfig = { apiKey: string; method: "sms" | "whatsapp"; templateId?: number };

export async function sendOtpAuthentica(cfg: AuthenticaConfig, phone: string, code: string): Promise<void> {
  const body: Record<string, unknown> = { method: cfg.method, phone: "+" + toInternational(phone), otp: code };
  if (cfg.templateId) body.template_id = cfg.templateId;
  const res = await fetch(AUTHENTICA_URL, {
    method: "POST",
    headers: { "X-Authorization": cfg.apiKey, Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let ok = res.ok;
  try {
    const j = JSON.parse(text) as { success?: boolean };
    if (j.success === false) ok = false;
  } catch {
    /* رد غير JSON: نعتمد على حالة HTTP */
  }
  if (!ok) throw new Error(`authentica ${res.status}: ${text.slice(0, 300)}`);
}
