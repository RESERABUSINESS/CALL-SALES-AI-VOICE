import { body, cleanText, fail, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { ownCompany } from "@/lib/ownCompany";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const own = await ownCompany(params.id);
  if (!own) return fail("الشركة غير موجودة أو ما عندك صلاحية.", 404);
  const b = await body<{ name?: string; phone?: string }>(req);
  const name = cleanText(b?.name, 40);
  const phone = normalizePhone(b?.phone ?? "");
  if (!name) return fail("اكتب اسم الموظف.");
  if (!phone) return fail("رقم جوال الموظف لازم يكون سعودي ويبدأ بـ05.");
  const count = await db.employee.count({ where: { companyId: own.company.id } });
  if (count >= 500) return fail("وصلت الحد الأعلى للموظفين في الشركة.");
  const exists = await db.employee.findUnique({ where: { companyId_phone: { companyId: own.company.id, phone } } });
  if (exists) return fail("الرقم مضاف من قبل في هذي الشركة.");
  const emp = await db.employee.create({ data: { companyId: own.company.id, name, phone } });
  return ok({ id: emp.id });
}
