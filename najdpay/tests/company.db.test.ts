// قهوة الشركات على قاعدة بيانات حقيقية: الحد اليومي، الإيقاف، والمسح المتزامن.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/lib/db";
import { env } from "../src/lib/env";
import { makeCode } from "../src/lib/code";
import { employeeCodeId } from "../src/lib/companies";
import { redeem } from "../src/lib/subscriptions";
import { COOLDOWN_MS } from "../src/lib/rules";

const run = process.env.TEST_DATABASE_URL ? describe : describe.skip;

run("company coffee on the database", () => {
  let cafeId = "", staffId = "", companyId = "", employeeId = "";
  const code = (t: number) => makeCode(env.codeSecret(), employeeCodeId(employeeId), t).payload;

  beforeAll(async () => {
    await db.cafe.deleteMany({ where: { slug: "t-co-cafe" } });
    const cafe = await db.cafe.create({ data: { slug: "t-co-cafe", name: "مقهى الشركات", status: "approved" } });
    cafeId = cafe.id;
    staffId = (await db.staff.create({ data: { cafeId, name: "ب", phone: "0500000019", role: "barista", pinHash: "x" } })).id;
    const item = await db.menuItem.create({ data: { cafeId, name: "قهوة اليوم", priceHalalas: 1300 } });
    const company = await db.company.create({ data: { cafeId, name: "شركة اختبار", dailyLimit: 2, cupPriceHalalas: 1100, items: { create: [{ menuItemId: item.id }] } } });
    companyId = company.id;
    employeeId = (await db.employee.create({ data: { companyId, name: "موظف", phone: "0598888888" } })).id;
  });

  afterAll(async () => {
    await db.cafe.deleteMany({ where: { slug: "t-co-cafe" } });
    await db.$disconnect();
  });

  it("serves up to the daily limit with a gap between cups", async () => {
    const t1 = Date.now();
    expect(await redeem({ id: staffId, cafeId }, code(t1), new Date(t1))).toMatchObject({ ok: true, kind: "employee", leftToday: 1, items: [{ name: "قهوة اليوم" }] });
    expect(await redeem({ id: staffId, cafeId }, code(t1 + 1000), new Date(t1 + 1000))).toMatchObject({ ok: false, reason: "cooldown" });
    const t2 = t1 + COOLDOWN_MS + 1000;
    expect(await redeem({ id: staffId, cafeId }, code(t2), new Date(t2))).toMatchObject({ ok: true, leftToday: 0 });
    const t3 = t2 + COOLDOWN_MS + 1000;
    expect(await redeem({ id: staffId, cafeId }, code(t3), new Date(t3))).toMatchObject({ ok: false, reason: "daily_limit" });
  });

  it("refuses when the company is paused", async () => {
    await db.employeeRedemption.deleteMany({ where: { employeeId } });
    await db.employee.update({ where: { id: employeeId }, data: { lastRedeemAt: null } });
    await db.company.update({ where: { id: companyId }, data: { status: "paused" } });
    const t = Date.now();
    expect(await redeem({ id: staffId, cafeId }, code(t), new Date(t))).toMatchObject({ ok: false, reason: "company_paused" });
    await db.company.update({ where: { id: companyId }, data: { status: "active" } });
  });

  it("lets only one of several simultaneous scans through", async () => {
    await db.employeeRedemption.deleteMany({ where: { employeeId } });
    await db.employee.update({ where: { id: employeeId }, data: { lastRedeemAt: null } });
    const t = Date.now();
    const results = await Promise.all([1, 2, 3, 4].map(() => redeem({ id: staffId, cafeId }, code(t), new Date(t))));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await db.employeeRedemption.count({ where: { employeeId } })).toBe(1);
  });
});
