import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { currentCustomer } from "@/lib/auth";
import { makeCode } from "@/lib/code";
import { employeeCodeId } from "@/lib/companies";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { riyadhDayStart } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const customer = await currentCustomer();
  if (!customer) return fail("سجّل دخولك أول.", 401);
  const id = new URL(req.url).searchParams.get("emp") ?? "";
  const emp = await db.employee.findUnique({ where: { id }, include: { company: { include: { cafe: true } } } });
  // الموظف يشوف رمزه بس لو رقم جواله نفس رقم حسابه
  if (!emp || emp.phone !== customer.phone) return fail("الحساب غير موجود.", 404);
  if (!emp.active || emp.company.status !== "active" || emp.company.cafe.status !== "approved") return fail("قهوة الشركة موقوفة حاليًا.", 403);
  const used = await db.employeeRedemption.count({ where: { employeeId: emp.id, createdAt: { gte: riyadhDayStart() } } });
  const { payload, expiresAtMs } = makeCode(env.codeSecret(), employeeCodeId(emp.id), Date.now());
  return NextResponse.json(
    { ok: true, payload, expiresAtMs, cupsLeft: Math.max(0, emp.company.dailyLimit - used) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
