// بوابة ستريم باي (streampay.sa): رابط دفع لكل اشتراك على حساب المقهى نفسه، والتأكد من الدفع من ستريم باي مباشرة.
// المسارات والحقول من الحزمة الرسمية @streamsdk/typescript، ومنطق إثبات الدفع منقول بتبسيط من
// Genie-sa/better-auth-streampay (MIT): فاتورة مكتملة واحدة للرابط، مبلغها كامل، وبدون استرداد، وكل دفعة فيها ناجحة.
// ملاحظة: لازم يتجرب بعملية حقيقية صغيرة قبل الإطلاق.

export const SP_BASE = "https://stream-app-service.streampay.sa/api/v2";

type Query = Record<string, string | number | boolean | string[] | undefined>;

export class StreamPayError extends Error {
  constructor(public status: number, detail: string) {
    super(`streampay ${status}: ${detail}`);
  }
}

async function call(apiKey: string, method: "GET" | "POST", path: string, opts: { body?: unknown; query?: Query } = {}): Promise<unknown> {
  const url = new URL(SP_BASE + path);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v === undefined) continue;
    (Array.isArray(v) ? v : [v]).forEach((x) => url.searchParams.append(k, String(x)));
  }
  const res = await fetch(url, {
    method,
    headers: { "x-api-key": apiKey, Accept: "application/json", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  if (!res.ok) throw new StreamPayError(res.status, text.slice(0, 300));
  return text ? JSON.parse(text) : {};
}

const obj = (x: unknown) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {});
const str = (x: unknown) => (typeof x === "string" && x.length > 0 ? x : null);
const ID_RE = /^[A-Za-z0-9_-]{4,80}$/;

// "150.00" ← 15000 هللة
export const toSar = (halalas: number) => (halalas / 100).toFixed(2);
// 15000 ← "150.00"، وأي قيمة غير صالحة ترجع null
export function toHalalas(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+(\.\d{1,2})?$/.test(v.trim()) ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  const h = Math.round(n * 100);
  return Number.isSafeInteger(h) ? h : null;
}

// منتج دفعة وحدة بسعر الباقة. السعر شامل الضريبة، فالعميل يدفع نفس الرقم اللي يشوفه.
export async function createProduct(apiKey: string, p: { name: string; priceHalalas: number }): Promise<string> {
  const r = obj(
    await call(apiKey, "POST", "/products", {
      body: {
        name: p.name.slice(0, 200),
        price: toSar(p.priceHalalas),
        type: "ONE_OFF",
        is_one_time: true,
        recurring_interval_count: 1,
        is_price_inclusive_of_vat: true,
      },
    }),
  );
  const id = str(r.id);
  if (!id) throw new Error("streampay: المنتج بدون رقم");
  return id;
}

// رابط دفع لمرة وحدة، ينتهي بعد ساعة
export async function createPaymentLink(
  apiKey: string,
  p: { productId: string; name: string; successUrl: string; failureUrl: string; paymentId: string; now?: number },
): Promise<{ id: string; url: string }> {
  const r = obj(
    await call(apiKey, "POST", "/payment_links", {
      body: {
        name: p.name.slice(0, 200),
        currency: "SAR",
        items: [{ product_id: p.productId, quantity: 1 }],
        max_number_of_payments: 1,
        valid_until: new Date((p.now ?? Date.now()) + 3600e3).toISOString(),
        success_redirect_url: p.successUrl,
        failure_redirect_url: p.failureUrl,
        custom_metadata: { najdpay_payment_id: p.paymentId },
      },
    }),
  );
  const id = str(r.id), url = str(r.url);
  if (!id || !url) throw new Error("streampay: رابط الدفع ناقص");
  return { id, url };
}

export type PaidCheck = "paid" | "unpaid" | "review";

// هل انْدفع رابط الدفع فعلًا بالمبلغ كامل؟ "review" = شي غريب (أكثر من فاتورة، مبلغ مختلف، استرداد) ما نفعّل عليه.
export async function checkPaymentLink(apiKey: string, linkId: string, amountHalalas: number): Promise<PaidCheck> {
  if (!ID_RE.test(linkId)) throw new Error("streampay: رقم رابط غير صحيح");
  const list = obj(
    await call(apiKey, "GET", "/invoices", { query: { payment_link_id: linkId, include_payments: true, statuses: ["COMPLETED"], limit: 2 } }),
  );
  const invoices = Array.isArray(list.data) ? list.data.map(obj) : [];
  if (invoices.length === 0) {
    const link = obj(await call(apiKey, "GET", `/payment_links/${linkId}`));
    const collected = [link.amount_collected_in_smallest_unit, link.amount_collected].filter((a) => a != null);
    return collected.some((a) => Number(a) !== 0) ? "review" : "unpaid";
  }
  const inv = invoices[0];
  if (invoices.length !== 1 || obj(list.pagination).has_next_page || inv.payment_link_id !== linkId) return "review";
  if (inv.status !== "COMPLETED" || inv.currency !== "SAR") return "review";
  const total = toHalalas(inv.total_amount);
  if (total !== amountHalalas) return "review";
  if (inv.paid_amount_in_smallest_unit != null && inv.paid_amount_in_smallest_unit !== total) return "review";
  if ((Number(inv.remaining_amount_in_smallest_unit ?? 0) || 0) !== 0) return "review";
  if ((toHalalas(inv.total_refunded ?? "0") ?? 1) !== 0) return "review";

  const payments = Array.isArray(inv.payments) ? inv.payments.map(obj) : [];
  if (payments.length !== 1) return "review";
  const pid = str(payments[0].id);
  if (!pid || !ID_RE.test(pid)) return "review";
  const pay = obj(await call(apiKey, "GET", `/payments/${pid}`));
  const okStatus = pay.current_status === "SUCCEEDED" || pay.current_status === "SETTLED";
  const refunded = toHalalas(String(pay.amount_refunded ?? 0));
  if (pay.id !== pid || !okStatus || pay.currency !== "SAR" || pay.amount_in_smallest_unit !== total || refunded !== 0) return "review";
  return "paid";
}

// يتأكد إن المفتاح شغّال: طلب قراءة بسيط. 401 أو 403 = المفتاح غلط.
export async function verifyStreamPayKey(apiKey: string): Promise<boolean> {
  try {
    await call(apiKey, "GET", "/products", { query: { limit: 1 } });
    return true;
  } catch (e) {
    if (e instanceof StreamPayError && (e.status === 401 || e.status === 403)) return false;
    throw e;
  }
}
