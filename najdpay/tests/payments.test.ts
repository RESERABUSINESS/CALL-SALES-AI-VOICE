import { afterEach, describe, expect, it, vi } from "vitest";
import { mask, open, seal } from "../src/lib/vault";
import { createInvoice, fetchInvoice, isPaidInFull } from "../src/lib/moyasar";
import { sendSmsWith, toInternational } from "../src/lib/sms";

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

describe("moyasar", () => {
  it("creates an invoice with basic auth and halalas", async () => {
    const f = stubFetch(201, { id: "inv_123", status: "initiated", amount: 15000, currency: "SAR", url: "https://checkout.example/inv_123" });
    const inv = await createInvoice(KEY, { amountHalalas: 15000, description: "باقة", returnUrl: "https://x/pay/return/p1", paymentId: "p1" });
    expect(inv.url).toContain("inv_123");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.moyasar.com/v1/invoices");
    expect((init.headers as Record<string, string>).Authorization).toBe("Basic " + Buffer.from(`${KEY}:`).toString("base64"));
    expect(JSON.parse(init.body as string)).toMatchObject({ amount: 15000, currency: "SAR", metadata: { najdpay_payment_id: "p1" } });
  });
  it("throws on gateway errors", async () => {
    stubFetch(401, { message: "unauthorized" });
    await expect(fetchInvoice(KEY, "inv_123")).rejects.toThrow(/401/);
  });
  it("rejects odd invoice ids before calling", async () => {
    const f = stubFetch(200, {});
    await expect(fetchInvoice(KEY, "../payments")).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });
  it("only counts paid, exact amount, SAR", () => {
    const base = { id: "i", status: "paid", amount: 15000, currency: "SAR" };
    expect(isPaidInFull(base, 15000)).toBe(true);
    expect(isPaidInFull({ ...base, status: "initiated" }, 15000)).toBe(false);
    expect(isPaidInFull({ ...base, amount: 100 }, 15000)).toBe(false);
    expect(isPaidInFull({ ...base, currency: "USD" }, 15000)).toBe(false);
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
