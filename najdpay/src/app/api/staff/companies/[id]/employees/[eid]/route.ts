import { body, fail, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { ownCompany } from "@/lib/ownCompany";

async function ownEmployee(companyId: string, employeeId: string) {
  const own = await ownCompany(companyId);
  if (!own) return null;
  const emp = await db.employee.findUnique({ where: { id: employeeId } });
  return emp && emp.companyId === own.company.id ? emp : null;
}

export async function PATCH(req: Request, { params }: { params: { id: string; eid: string } }) {
  const emp = await ownEmployee(params.id, params.eid);
  if (!emp) return fail("الموظف غير موجود.", 404);
  const b = await body<{ active?: boolean }>(req);
  if (typeof b?.active !== "boolean") return fail("طلب غير صحيح.");
  await db.employee.update({ where: { id: emp.id }, data: { active: b.active } });
  return ok();
}

export async function DELETE(_req: Request, { params }: { params: { id: string; eid: string } }) {
  const emp = await ownEmployee(params.id, params.eid);
  if (!emp) return fail("الموظف غير موجود.", 404);
  await db.employee.delete({ where: { id: emp.id } });
  return ok();
}
