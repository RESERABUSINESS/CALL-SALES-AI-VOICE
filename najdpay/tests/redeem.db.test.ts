// اختبار على قاعدة بيانات حقيقية: الدفع، الصرف، فترة الانتظار، وصرفين بنفس اللحظة.
// يشتغل لما يكون TEST_DATABASE_URL موجود (npm test يضبطه من vitest.config).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/lib/db";
import { env } from "../src/lib/env";
import { makeCode } from "../src/lib/code";
import { markPaymentPaid, redeem, startCheckout } from "../src/lib/subscriptions";
import { COOLDOWN_MS } from "../src/lib/rules";

const run = process.env.TEST_DATABASE_URL ? describe : describe.skip;

run("subscription flow on the database", () => {
  let cafeId = "";
  let otherCafeId = "";
  let staffId = "";
  let packageId = "";
  let customerId = "";
  let pendingCafeId = "";

  beforeAll(async () => {
    await db.cafe.deleteMany({ where: { slug: { in: ["t-cafe", "t-other"] } } });
    await db.customer.deleteMany({ where: { phone: "0599999999" } });
    const cafe = await db.cafe.create({ data: { slug: "t-cafe", name: "مقهى اختبار", status: "approved" } });
    const other = await db.cafe.create({ data: { slug: "t-other", name: "مقهى ثاني" } });
    pendingCafeId = other.id;
    cafeId = cafe.id;
    otherCafeId = other.id;
    staffId = (await db.staff.create({ data: { cafeId, name: "ب", phone: "0500000009", role: "barista", pinHash: "x" } })).id;
    const item = await db.menuItem.create({ data: { cafeId, name: "أمريكانو", priceHalalas: 1300 } });
    packageId = (
      await db.package.create({
        data: { cafeId, title: "قهوة اليوم", cups: 2, priceHalalas: 2000, normalCupHalalas: 1300, items: { create: [{ menuItemId: item.id }] } },
      })
    ).id;
    customerId = (await db.customer.create({ data: { phone: "0599999999", name: "اختبار" } })).id;
  });

  afterAll(async () => {
    await db.cafe.deleteMany({ where: { slug: { in: ["t-cafe", "t-other"] } } });
    await db.customer.deleteMany({ where: { phone: "0599999999" } });
    await db.$disconnect();
  });

  it("refuses checkout at a cafe that is not approved yet", async () => {
    const item = await db.menuItem.create({ data: { cafeId: pendingCafeId, name: "لاتيه", priceHalalas: 1700 } });
    const pkg = await db.package.create({
      data: { cafeId: pendingCafeId, title: "تجربة", cups: 5, priceHalalas: 5000, normalCupHalalas: 1700, items: { create: [{ menuItemId: item.id }] } },
    });
    const r = await startCheckout(customerId, pkg.id);
    expect(r.ok).toBe(false);
    expect(await db.subscription.count({ where: { cafeId: pendingCafeId } })).toBe(0);
  });

  it("activates only after payment, once, and blocks a second purchase", async () => {
    const r = await startCheckout(customerId, packageId);
    expect(r.ok).toBe(true);
    const sub = await db.subscription.findFirstOrThrow({ where: { customerId }, include: { payments: true } });
    expect(sub.status).toBe("pending");
    const t0 = Date.now();
    expect(await redeem({ id: staffId, cafeId }, makeCode(env.codeSecret(), sub.id, t0).payload, new Date(t0))).toMatchObject({ ok: false, reason: "inactive" });

    const paid = await markPaymentPaid(sub.payments[0].id);
    expect(paid?.status).toBe("active");
    expect(await markPaymentPaid(sub.payments[0].id)).toBeNull();
    expect((await startCheckout(customerId, packageId)).ok).toBe(false);
  });

  it("redeems, enforces cooldown, other cafe and empty package", async () => {
    const sub = await db.subscription.findFirstOrThrow({ where: { customerId, status: "active" } });
    const t1 = Date.now();
    const code1 = makeCode(env.codeSecret(), sub.id, t1).payload;

    expect(await redeem({ id: staffId, cafeId: otherCafeId }, code1, new Date(t1))).toMatchObject({ ok: false, reason: "wrong_cafe" });

    const first = await redeem({ id: staffId, cafeId }, code1, new Date(t1));
    expect(first).toMatchObject({ ok: true, cupsLeft: 1, items: [{ name: "أمريكانو", surchargeHalalas: 0 }] });

    const again = await redeem({ id: staffId, cafeId }, code1, new Date(t1 + 1000));
    expect(again).toMatchObject({ ok: false, reason: "cooldown" });

    const t2 = t1 + COOLDOWN_MS + 1000;
    expect(await redeem({ id: staffId, cafeId }, makeCode(env.codeSecret(), sub.id, t2).payload, new Date(t2))).toMatchObject({ ok: true, cupsLeft: 0 });

    const t3 = t2 + COOLDOWN_MS + 1000;
    expect(await redeem({ id: staffId, cafeId }, makeCode(env.codeSecret(), sub.id, t3).payload, new Date(t3))).toMatchObject({ ok: false, reason: "empty" });
    expect(await db.redemption.count({ where: { subscriptionId: sub.id } })).toBe(2);
  });

  it("lets only one of two simultaneous scans through", async () => {
    await db.subscription.updateMany({ where: { customerId }, data: { cupsLeft: 5, lastRedeemAt: null } });
    const sub = await db.subscription.findFirstOrThrow({ where: { customerId, status: "active" } });
    const t = Date.now() + 10 * COOLDOWN_MS;
    const code = makeCode(env.codeSecret(), sub.id, t).payload;
    const results = await Promise.all([1, 2, 3].map(() => redeem({ id: staffId, cafeId }, code, new Date(t))));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await db.subscription.findUniqueOrThrow({ where: { id: sub.id } })).cupsLeft).toBe(4);
  });
});
