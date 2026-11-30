// بيانات مقهى تجريبي للتطوير والعرض. تشغيل: npm run db:seed
import { PrismaClient } from "@prisma/client";
import { hashPin } from "../src/lib/crypto";

const db = new PrismaClient();

async function main() {
  await db.cafe.deleteMany({ where: { slug: "almarkaz" } });

  const cafe = await db.cafe.create({
    data: { slug: "almarkaz", name: "قهوة المِركاز", district: "العليا، الرياض", status: "approved", approvedAt: new Date() },
  });

  await db.staff.createMany({
    data: [
      { cafeId: cafe.id, name: "صاحب المقهى", phone: "0500000001", role: "owner", pinHash: hashPin("1234") },
      { cafeId: cafe.id, name: "الباريستا", phone: "0500000002", role: "barista", pinHash: hashPin("5678") },
    ],
  });

  const menu = [
    { name: "قهوة اليوم", price: 13, extra: 0 },
    { name: "أمريكانو", price: 13, extra: 0 },
    { name: "لاتيه", price: 17, extra: 0 },
    { name: "كورتادو", price: 16, extra: 0 },
    { name: "فلات وايت", price: 17, extra: 0 },
    { name: "سبانش لاتيه", price: 19, extra: 0 },
    { name: "V60", price: 18, extra: 0 },
    { name: "لاتيه الهيل", price: 20, extra: 3, custom: true },
  ];
  const items: Record<string, string> = {};
  for (let i = 0; i < menu.length; i++) {
    const m = menu[i];
    const row = await db.menuItem.create({
      data: { cafeId: cafe.id, name: m.name, priceHalalas: m.price * 100, surchargeHalalas: m.extra * 100, custom: !!m.custom, sort: i },
    });
    items[m.name] = row.id;
  }

  const pick = (...names: string[]) => names.map((n) => ({ menuItemId: items[n] }));
  const classic = pick("قهوة اليوم", "أمريكانو", "لاتيه", "كورتادو", "فلات وايت", "لاتيه الهيل");

  await db.package.create({
    data: { cafeId: cafe.id, title: "قهوة اليوم", cups: 20, priceHalalas: 18000, normalCupHalalas: 1300, sort: 0, items: { create: pick("قهوة اليوم", "أمريكانو") } },
  });
  await db.package.create({
    data: { cafeId: cafe.id, title: "الكلاسيك", cups: 20, priceHalalas: 26000, normalCupHalalas: 1700, sort: 1, items: { create: classic } },
  });
  await db.package.create({
    data: { cafeId: cafe.id, title: "الكلاسيك", cups: 30, priceHalalas: 36000, normalCupHalalas: 1700, sort: 2, items: { create: classic } },
  });

  console.log("تم: مقهى تجريبي /c/almarkaz · دخول الطاقم: 0500000001 رقم سري 1234 (صاحب المقهى)، 0500000002 رقم سري 5678 (باريستا)");
}

main().finally(() => db.$disconnect());
