// قائمة وباقات جاهزة لأي مقهى جديد، يعدّلها صاحب المقهى بعدين.
import type { Prisma } from "@prisma/client";

export const STARTER_MENU = [
  { name: "قهوة اليوم", price: 13 },
  { name: "أمريكانو", price: 13 },
  { name: "لاتيه", price: 17 },
  { name: "كورتادو", price: 16 },
  { name: "فلات وايت", price: 17 },
  { name: "سبانش لاتيه", price: 19 },
];

export async function createStarter(tx: Prisma.TransactionClient, cafeId: string) {
  const ids: Record<string, string> = {};
  for (let i = 0; i < STARTER_MENU.length; i++) {
    const m = STARTER_MENU[i];
    ids[m.name] = (await tx.menuItem.create({ data: { cafeId, name: m.name, priceHalalas: m.price * 100, sort: i } })).id;
  }
  const pick = (...n: string[]) => n.map((x) => ({ menuItemId: ids[x] }));
  await tx.package.create({
    data: { cafeId, title: "قهوة اليوم", cups: 20, priceHalalas: 18000, normalCupHalalas: 1300, sort: 0, items: { create: pick("قهوة اليوم", "أمريكانو") } },
  });
  await tx.package.create({
    data: { cafeId, title: "الكلاسيك", cups: 20, priceHalalas: 26000, normalCupHalalas: 1700, sort: 1, items: { create: pick("قهوة اليوم", "أمريكانو", "لاتيه", "كورتادو", "فلات وايت") } },
  });
}
