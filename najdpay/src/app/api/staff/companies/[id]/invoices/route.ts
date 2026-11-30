// تسجيل استلام دفعة الشهر الحالي من الشركة (تحويل بنكي أو رابط دفع خارج المنصة)
import { fail, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { monthlyEstimate } from "@/lib/companies";
import { ownCompany } from "@/lib/ownCompany";
import { riyadhPeriod } from "@/lib/time";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const own = await ownCompany(params.id);
  if (!own) return fail("الشركة غير موجودة أو ما عندك صلاحية.", 404);
  const period = riyadhPeriod();
  const exists = await db.companyInvoice.findUnique({ where: { companyId_period: { companyId: own.company.id, period } } });
  if (exists) return fail("دفعة هذا الشهر مسجلة من قبل.");
  const active = await db.employee.count({ where: { companyId: own.company.id, active: true } });
  const amount = monthlyEstimate(own.company, active);
  await db.companyInvoice.create({ data: { companyId: own.company.id, period, amountHalalas: amount, employees: active } });
  return ok({ period, amount });
}
