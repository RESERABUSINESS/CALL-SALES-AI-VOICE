import { afterEach, describe, expect, it, vi } from "vitest";
import { mask, open, seal } from "../src/lib/vault";
import { checkPaymentLink, createPaymentLink, createProduct, toHalalas } from "../src/lib/streampay";
import { sendSmsWith, toInternational } from "../src/lib/sms";
import { sendOtpAuthentica } from "../src/lib/authentica";

const MASTER = "master-secret-master-secret-master-secret";
const KEY = "sk_test_abcdefghijklmnop1234";

afterEach(() => vi.unstubAllGlobals());

function stubFetch(status: number, body: unknown) {
  const f = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", f);
  return f;
}

describe("vault", () => {
  it("round-trips and never stores plain text", () => {
    const s = seal(MASTER, KEY);
    expect(s).not.toContain(KEY);
    expect(open(MASTER, s)).toBe(KEY);
  });
  it("rejects wrong master key or tampering", () => {
    const s = seal(MASTER, KEY);
    expect(open("another-secret-another-secret-another", s)).toBeNull();
    const parts = s.split(".");
    parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("A") ? "BB" : "AA");
    expect(open(MASTER, parts.join("."))).toBeNull();
    expect(open(MASTER, "junk")).toBeNull();
  });
  it("masks keys", () => {
    expect(mask(KEY)).toBe("sk_test…1234");
  });
});

// يرد على كل طلب حسب المسار، ويسجّل الطلبات
function routeFetch(routes: Record<string, unknown>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = vi.fn(async (u: URL | string, init: RequestInit) => {
    const url = String(u);
    calls.push({ url, init });
    const path = new URL(url).pathname.replace("/api/v2", "");
    const hit = Object.entries(routes).find(([k]) => path === k);
    if (!hit) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify(hit[1]), { status: 200 });
  });
  vi.stubGlobal("fetch", f);
  return calls;
}
const paidInvoice = {
  id: "inv1", status: "COMPLETED", payment_link_id: "pl_123", currency: "SAR", total_amount: "150.00",
  paid_amount_in_smallest_unit: 15000, remaining_amount_in_smallest_unit: 0, total_refunded: "0", payments: [{ id: "pay_1" }],
};
const paidPayment = { id: "pay_1", current_status: "SUCCEEDED", currency: "SAR", amount_in_smallest_unit: 15000, amount_refunded: 0 };

describe("streampay", () => {
  it("converts SAR strings safely", () => {
    expect(toHalalas("150.00")).toBe(15000);
    expect(toHalalas("12.5")).toBe(1250);
    expect(toHalalas("abc")).toBeNull();
  });
  it("creates a one-off product with the api key header", async () => {
    const calls = routeFetch({ "/products": { id: "prod_1" } });
    expect(await createProduct(KEY, { name: "باقة", priceHalalas: 15000 })).toBe("prod_1");
    expect((calls[0].init.headers as Record<string, string>)["x-api-key"]).toBe(KEY);
    expect(JSON.parse(calls[0].init.body as string)).toMatchObject({ price: "150.00", type: "ONE_OFF", is_one_time: true });
  });
  it("creates a single-use payment link back to our return page", async () => {
    const calls = routeFetch({ "/payment_links": { id: "pl_123", url: "https://pay.example/pl_123" } });
    const link = await createPaymentLink(KEY, { productId: "prod_1", name: "x", successUrl: "https://a/pay/return/p1", failureUrl: "https://a/pay/return/p1?f=1", paymentId: "p1" });
    expect(link).toEqual({ id: "pl_123", url: "https://pay.example/pl_123" });
    expect(JSON.parse(calls[0].init.body as string)).toMatchObject({
      currency: "SAR", items: [{ product_id: "prod_1", quantity: 1 }], max_number_of_payments: 1, custom_metadata: { najdpay_payment_id: "p1" },
    });
  });
  it("paid only when one complete invoice and a succeeded payment match the amount", async () => {
    const calls = routeFetch({ "/invoices": { data: [paidInvoice] }, "/payments/pay_1": paidPayment });
    expect(await checkPaymentLink(KEY, "pl_123", 15000)).toBe("paid");
    const q = new URL(calls[0].url).searchParams;
    expect(q.get("payment_link_id")).toBe("pl_123");
    expect(q.getAll("statuses")).toEqual(["COMPLETED"]);
  });
  it("wrong amount, refund or two invoices go to review", async () => {
    routeFetch({ "/invoices": { data: [paidInvoice] }, "/payments/pay_1": paidPayment });
    expect(await checkPaymentLink(KEY, "pl_123", 9900)).toBe("review");
    routeFetch({ "/invoices": { data: [{ ...paidInvoice, total_refunded: "150.00" }] }, "/payments/pay_1": paidPayment });
    expect(await checkPaymentLink(KEY, "pl_123", 15000)).toBe("review");
    routeFetch({ "/invoices": { data: [paidInvoice, { ...paidInvoice, id: "inv2" }] } });
    expect(await checkPaymentLink(KEY, "pl_123", 15000)).toBe("review");
    routeFetch({ "/invoices": { data: [paidInvoice] }, "/payments/pay_1": { ...paidPayment, current_status: "FAILED" } });
    expect(await checkPaymentLink(KEY, "pl_123", 15000)).toBe("review");
  });
  it("no invoice and nothing collected is unpaid", async () => {
    routeFetch({ "/invoices": { data: [] }, "/payment_links/pl_123": { id: "pl_123", amount_collected: "0.00" } });
    expect(await checkPaymentLink(KEY, "pl_123", 15000)).toBe("unpaid");
  });
  it("gateway errors throw and odd ids are refused before calling", async () => {
    stubFetch(401, { message: "unauthorized" });
    await expect(checkPaymentLink(KEY, "pl_123", 15000)).rejects.toThrow(/401/);
    const f = stubFetch(200, {});
    await expect(checkPaymentLink(KEY, "../x", 15000)).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });
});

describe("sms", () => {
  it("formats saudi numbers", () => expect(toInternational("0512345678")).toBe("966512345678"));
  it("console provider does not call the network", async () => {
    const f = stubFetch(200, {});
    await sendSmsWith({ provider: "console" }, "0512345678", "hi");
    expect(f).not.toHaveBeenCalled();
  });
  it("taqnyat sends bearer + recipient", async () => {
    const f = stubFetch(201, { statusCode: 201 });
    await sendSmsWith({ provider: "taqnyat", token: "tok", sender: "NajdPay" }, "0512345678", "رمز");
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(JSON.parse(init.body as string)).toEqual({ recipients: ["966512345678"], body: "رمز", sender: "NajdPay" });
  });
  it("taqnyat failure throws", async () => {
    stubFetch(400, { message: "bad" });
    await expect(sendSmsWith({ provider: "taqnyat", token: "t", sender: "s" }, "0512345678", "x")).rejects.toThrow(/400/);
  });
});

describe("authentica otp", () => {
  it("sends our own code in international format with the api key header", async () => {
    const f = stubFetch(200, { success: true, data: null, message: "OTP send successfully" });
    await sendOtpAuthentica({ apiKey: "k1", method: "whatsapp", templateId: 31 }, "0512345678", "4821");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.authentica.sa/api/v2/send-otp");
    expect((init.headers as Record<string, string>)["X-Authorization"]).toBe("k1");
    expect(JSON.parse(init.body as string)).toEqual({ method: "whatsapp", phone: "+966512345678", otp: "4821", template_id: 31 });
  });
  it("throws on http errors and on success:false", async () => {
    stubFetch(401, { errors: [{ message: "Unauthorized" }] });
    await expect(sendOtpAuthentica({ apiKey: "bad", method: "sms" }, "0512345678", "1")).rejects.toThrow(/401/);
    stubFetch(200, { success: false, message: "no balance" });
    await expect(sendOtpAuthentica({ apiKey: "k", method: "sms" }, "0512345678", "1")).rejects.toThrow(/no balance/);
  });
});
