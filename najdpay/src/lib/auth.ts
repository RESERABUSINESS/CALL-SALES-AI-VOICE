import { db } from "./db";
import { getSession } from "./session";

export async function currentCustomer() {
  const id = getSession("customer");
  return id ? db.customer.findUnique({ where: { id } }) : null;
}

export async function currentStaff() {
  const id = getSession("staff");
  const s = id ? await db.staff.findUnique({ where: { id }, include: { cafe: true } }) : null;
  // الموظف الموقوف يطلع من الجلسة على طول
  return s && s.active ? s : null;
}

export async function requireOwner() {
  const s = await currentStaff();
  return s && s.role === "owner" ? s : null;
}
