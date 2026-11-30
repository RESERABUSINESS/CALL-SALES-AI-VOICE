import { body, cleanText, fail, ok } from "@/lib/api";
import { currentCustomer } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const customer = await currentCustomer();
  if (!customer) return fail("سجّل دخولك أول.", 401);
  const b = await body<{ name?: string }>(req);
  const name = cleanText(b?.name, 40);
  if (!name) return fail("اكتب اسمك (٤٠ حرف كحد أقصى).");
  await db.customer.update({ where: { id: customer.id }, data: { name } });
  return ok({ name });
}
