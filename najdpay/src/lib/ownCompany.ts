import { requireOwner } from "./auth";
import { db } from "./db";

// يرجع الشركة لو تابعة لمقهى صاحب الحساب الحالي، وإلا لا شي
export async function ownCompany(id: string) {
  const owner = await requireOwner();
  if (!owner) return null;
  const company = await db.company.findUnique({ where: { id } });
  return company && company.cafeId === owner.cafeId ? { owner, company } : null;
}
