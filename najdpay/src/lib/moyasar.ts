// بوابة ميسر: إنشاء فاتورة دفع لكل اشتراك، والتأكد من حالتها من البوابة نفسها.
// كل مقهى عنده حساب تاجر ومفتاح سري خاص فيه، فالفلوس تنزل في حساب المقهى مباشرة.
// ملاحظة: هذا الربط مبني على واجهة ميسر المعروفة (الفواتير)، ولازم يتجرب بعملية حقيقية صغيرة قبل الإطلاق.

export const MOYASAR_BASE = "https://api.moyasar.com/v1";
const BASE = MOYASAR_BASE;

export type Invoice = { id: string; status: string; amount: number; currency: string; url?: string };

export class KeyError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

function auth(secretKey: string) {
  // المفتاح السري كاسم مستخدم بدون كلمة مرور
  return "Basic " + Buffer.from(`${secretKey}:`).toString("base64");
}

async function request(secretKey: string, method: "GET" | "POST", path: string, body?: unknown): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: auth(secretKey), "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  if (!res.ok) throw new KeyError(res.status, `moyasar ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

function toInvoice(x: unknown): Invoice {
  const o = (x ?? {}) as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.status !== "string" || typeof o.amount !== "number") throw new Error("moyasar: رد غير متوقع");
  return { id: o.id, status: o.status, amount: o.amount, currency: String(o.currency ?? ""), url: typeof o.url === "string" ? o.url : undefined };
}

export async function createInvoice(secretKey: string, p: { amountHalalas: number; description: string; returnUrl: string; paymentId: string }): Promise<Invoice> {
  const inv = toInvoice(
    await request(secretKey, "POST", "/invoices", {
      amount: p.amountHalalas,
      currency: "SAR",
      description: p.description.slice(0, 250),
      callback_url: p.returnUrl,
      success_url: p.returnUrl,
      back_url: p.returnUrl,
      metadata: { najdpay_payment_id: p.paymentId },
    }),
  );
  if (!inv.url) throw new Error("moyasar: الفاتورة بدون رابط دفع");
  return inv;
}

export async function fetchInvoice(secretKey: string, invoiceId: string): Promise<Invoice> {
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(invoiceId)) throw new Error("moyasar: رقم فاتورة غير صحيح");
  return toInvoice(await request(secretKey, "GET", `/invoices/${invoiceId}`));
}

// الفاتورة مدفوعة فعلًا، بنفس المبلغ والعملة
export function isPaidInFull(inv: Invoice, amountHalalas: number): boolean {
  return inv.status === "paid" && inv.amount === amountHalalas && inv.currency.toUpperCase() === "SAR";
}

// يتأكد إن المفتاح السري شغّال: طلب قراءة بسيط. 401 أو 403 = المفتاح غلط.
export async function verifyMoyasarKey(secretKey: string): Promise<boolean> {
  try {
    await request(secretKey, "GET", "/invoices?per=1");
    return true;
  } catch (e) {
    if (e instanceof KeyError && (e.status === 401 || e.status === 403)) return false;
    throw e;
  }
}
