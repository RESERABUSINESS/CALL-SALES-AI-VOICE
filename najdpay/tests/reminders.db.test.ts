// تذكير التجديد: ينرسل مرة وحدة، وبس للاشتراك اللي يقرب يخلص.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "../src/lib/db";
import { reminderText, sendRenewalReminders } from "../src/lib/reminders";

const run = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const NOW = new Date("2026-12-10T09:00:00Z");
const DAY = 864e5;

describe("reminder text", () => {
  const base = { cafe: "قهوة المِركاز", title: "الكلاسيك", url: "https://najdpay.app/c/almarkaz", now: NOW };
  it("mentions days left or cups left, and the renew link", () => {
    expect(reminderText({ ...base, cupsLeft: 10, endsAt: new Date(NOW.getTime() + 2 * DAY) })).toContain("تنتهي بعد");
    expect(reminderText({ ...base, cupsLeft: 10, endsAt: new Date(NOW.getTime() + DAY / 2) })).toContain("تنتهي بكرة");
    expect(reminderText({ ...base, cupsLeft: 1, endsAt: new Date(NOW.getTime() + 9 * DAY) })).toContain("كوب واحد");
    expect(reminderText({ ...base, cupsLeft: 1, endsAt: new Date(NOW.getTime() + 9 * DAY) })).toContain(base.url);
  });
});

run("renewal reminders on the database", () => {
  let cafeId = "", packageId = "";
  // كل اشتراك لعميل مختلف، لأن العميل ما يكون عنده إلا اشتراك فعّال واحد في المقهى
  let n = 0;
  const sub = async (over: Record<string, unknown>) =>
    db.subscription.create({
      data: { cafeId, packageId, customerId: (await db.customer.create({ data: { phone: `05977000${String(n++).padStart(2, "0")}`, name: "ع" } })).id, status: "active", title: "قهوة اليوم", cups: 20, cupsLeft: 15, priceHalalas: 18000, itemsSnapshot: [], startsAt: new Date(NOW.getTime() - 20 * DAY), endsAt: new Date(NOW.getTime() + 10 * DAY), ...over },
    });

  beforeAll(async () => {
    await db.cafe.deleteMany({ where: { slug: "t-remind" } });
    await db.customer.deleteMany({ where: { phone: { startsWith: "05977000" } } });
    cafeId = (await db.cafe.create({ data: { slug: "t-remind", name: "مقهى التذكير", status: "approved" } })).id;
    packageId = (await db.package.create({ data: { cafeId, title: "قهوة اليوم", cups: 20, priceHalalas: 18000, normalCupHalalas: 1300 } })).id;
  });
  afterAll(async () => {
    await db.subscription.deleteMany({ where: { cafeId } });
    await db.cafe.deleteMany({ where: { slug: "t-remind" } });
    await db.customer.deleteMany({ where: { phone: { startsWith: "05977000" } } });
    await db.$disconnect();
  });

  it("sends once for a subscription ending soon or almost out of cups, and skips the rest", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const ending = await sub({ endsAt: new Date(NOW.getTime() + DAY) });
    const fewCups = await sub({ cupsLeft: 2 });
    const fine = await sub({});
    const used = await sub({ cupsLeft: 0, endsAt: new Date(NOW.getTime() + DAY) });

    expect(await sendRenewalReminders(NOW, { provider: "console" })).toBe(2);
    expect(await sendRenewalReminders(NOW, { provider: "console" })).toBe(0);
    const got = await db.subscription.findMany({ where: { id: { in: [ending.id, fewCups.id, fine.id, used.id] } } });
    const sent = (id: string) => !!got.find((g) => g.id === id)!.reminderSentAt;
    expect([sent(ending.id), sent(fewCups.id), sent(fine.id), sent(used.id)]).toEqual([true, true, false, false]);
    expect(log.mock.calls.filter((c) => String(c[0]).includes("[sms:console]")).length).toBe(2);
    log.mockRestore();
  });

  it("skips a customer who already renewed", async () => {
    await db.subscription.deleteMany({ where: { cafeId } });
    const old = await sub({ endsAt: new Date(NOW.getTime() + DAY) });
    await db.subscription.create({ data: { cafeId, packageId, customerId: old.customerId, status: "active", title: "x", cups: 20, cupsLeft: 20, priceHalalas: 1, itemsSnapshot: [], createdAt: new Date(old.createdAt.getTime() + 1000), endsAt: new Date(NOW.getTime() + 30 * DAY) } });
    expect(await sendRenewalReminders(NOW, { provider: "console" })).toBe(0);
  });

  it("follows the panel rules: off sends nothing, wider window catches more", async () => {
    await db.subscription.deleteMany({ where: { cafeId } });
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await sub({ endsAt: new Date(NOW.getTime() + 4 * DAY) });
    expect(await sendRenewalReminders(NOW, { provider: "console" }, { on: false, days: 7, cups: 2 })).toBe(0);
    expect(await sendRenewalReminders(NOW, { provider: "console" }, { on: true, days: 2, cups: 2 })).toBe(0);
    expect(await sendRenewalReminders(NOW, { provider: "console" }, { on: true, days: 5, cups: 2 })).toBe(1);
    log.mockRestore();
  });

  it("keeps the reminder for the next run when sending fails", async () => {
    await db.subscription.deleteMany({ where: { cafeId } });
    const s = await sub({ endsAt: new Date(NOW.getTime() + DAY) });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 500 })));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendRenewalReminders(NOW, { provider: "taqnyat", token: "t", sender: "s" })).toBe(0);
    expect((await db.subscription.findUnique({ where: { id: s.id } }))!.reminderSentAt).toBeNull();
    vi.unstubAllGlobals();
    err.mockRestore();
  });
});
