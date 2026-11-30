import { db } from "./db";
import { getSession } from "./session";

export async function currentCustomer() {
  const id = getSession("customer");
  return id ? db.customer.findUnique({ where: { id } }) : null;
}

export async function currentStaff() {
  const id = getSession("staff");
  return id ? db.staff.findUnique({ where: { id }, include: { cafe: true } }) : null;
}

export async function requireOwner() {
  const s = await currentStaff();
  return s && s.role === "owner" ? s : null;
}
