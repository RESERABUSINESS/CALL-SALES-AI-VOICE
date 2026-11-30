// إرسال الرسائل النصية. المزود الحالي: تقنيات. بدون مفتاح، الرسالة تنطبع في سجل الخادم بس.
// ملاحظة: الربط مبني على واجهة تقنيات المعروفة، ولازم يتجرب برسالة حقيقية قبل الإطلاق.

const TAQNYAT_URL = "https://api.taqnyat.sa/v1/messages";

// 05XXXXXXXX ← 9665XXXXXXXX
export function toInternational(phone: string): string {
  return "966" + phone.replace(/^0/, "");
}

export type SmsConfig = { provider: "console" } | { provider: "taqnyat"; token: string; sender: string };

export async function sendSmsWith(cfg: SmsConfig, phone: string, text: string): Promise<void> {
  if (cfg.provider === "console") {
    console.log(`[sms:console] ${phone}: ${text}`);
    return;
  }
  const res = await fetch(TAQNYAT_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ recipients: [toInternational(phone)], body: text, sender: cfg.sender }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`taqnyat ${res.status}: ${detail}`);
  }
}
