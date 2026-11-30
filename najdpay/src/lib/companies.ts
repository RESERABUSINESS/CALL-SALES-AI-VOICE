// قهوة الشركات: صرف كوب لموظف، وحساب الاستهلاك والفاتورة.
import { db } from "./db";
import { decideEmployeeRedeem } from "./rules";
import { riyadhDayStart, riyadhMonthStart, WORK_DAYS } from "./time";

// رموز الموظفين تبدأ بـ emp عشان الماسح يفرقها عن الاشتراكات
export const EMP_PREFIX = "emp";
export const employeeCodeId = (employeeId: string) => `${EMP_PREFIX}${employeeId}`;

export type Item = { name: string; surchargeHalalas: number };
export type EmployeeRedeemResult =
  | { ok: true; kind: "employee"; customerName: string; companyName: string; leftToday: number; dailyLimit: number; items: Item[] }
  | { ok: false; reason: string; waitSeconds?: number; customerName?: string };

export async function redeemEmployee(staff: { id: string; cafeId: string }, employeeId: string, now = new Date()): Promise<EmployeeRedeemResult> {
  const emp = await db.employee.findUnique({
    where: { id: employeeId },
    include: { company: { include: { items: { include: { menuItem: true } } } } },
  });
  if (!emp) return { ok: false, reason: "not_found" };
  const dayStart = riyadhDayStart(now);

  // قفل صف الموظف أثناء العملية: مسحتين بنفس اللحظة ما يتجاوزون الحد
  const out = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Employee" WHERE id = ${emp.id} FOR UPDATE`;
    const fresh = await tx.employee.findUniqueOrThrow({ where: { id: emp.id } });
    const usedToday = await tx.employeeRedemption.count({ where: { employeeId: emp.id, createdAt: { gte: dayStart } } });
    const decision = decideEmployeeRedeem({ staffCafeId: staff.cafeId, employee: fresh, company: emp.company, usedToday, now });
    if (!decision.ok) return { decision, usedToday };
    await tx.employeeRedemption.create({ data: { employeeId: emp.id, staffId: staff.id, createdAt: now } });
    await tx.employee.update({ where: { id: emp.id }, data: { lastRedeemAt: now } });
    return { decision, usedToday: usedToday + 1 };
  });

  if (!out.decision.ok) {
    return { ok: false, reason: out.decision.reason, customerName: emp.name, waitSeconds: "waitSeconds" in out.decision ? out.decision.waitSeconds : undefined };
  }
  return {
    ok: true,
    kind: "employee",
    customerName: emp.name,
    companyName: emp.company.name,
    dailyLimit: emp.company.dailyLimit,
    leftToday: Math.max(0, emp.company.dailyLimit - out.usedToday),
    items: emp.company.items.map((i) => i.menuItem).sort((a, b) => a.sort - b.sort).map((m) => ({ name: m.name, surchargeHalalas: m.surchargeHalalas })),
  };
}

// فاتورة الشهر المقدمة: الموظفين الفعّالين × أيام الدوام × الحد اليومي × سعر الكوب
export function monthlyEstimate(c: { dailyLimit: number; cupPriceHalalas: number }, activeEmployees: number) {
  return activeEmployees * WORK_DAYS * c.dailyLimit * c.cupPriceHalalas;
}

export async function monthUsage(companyId: string, now = new Date()) {
  const rows = await db.employeeRedemption.groupBy({
    by: ["employeeId"],
    where: { employee: { companyId }, createdAt: { gte: riyadhMonthStart(now) } },
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.employeeId, r._count._all])) as Record<string, number>;
}
