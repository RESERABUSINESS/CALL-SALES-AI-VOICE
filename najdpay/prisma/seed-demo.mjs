// المقهى التجريبي عند التشغيل:
// SEED_DEMO=1 يضيفه لو ما انضاف. REMOVE_DEMO=1 يحذفه هو وكل اللي تابع له (موظفينه وباقاته واشتراكاته). غير كذا ما يسوي شي.
import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const seed = process.env.SEED_DEMO === "1", remove = process.env.REMOVE_DEMO === "1";
if (!seed && !remove) process.exit(0);

const db = new PrismaClient();
const hashPin = (pin) => {
  const salt = randomBytes(16).toString("base64url");
  return `s1$${salt}$${scryptSync(pin, salt, 32).toString("base64url")}`;
};

async function main() {
  if (remove) {
    // الاشتراكات أول، لأن الاشتراك مربوط بالباقة وما ينحذف معها تلقائي
    await db.subscription.deleteMany({ where: { cafe: { slug: "almarkaz" } } });
    const r = await db.cafe.deleteMany({ where: { slug: "almarkaz" } });
    if (r.count) console.log("seed-demo: انحذف المقهى التجريبي");
    return;
  }
  if (await db.cafe.findUnique({ where: { slug: "almarkaz" } })) return;
  // المشرف طفّى الوضع التجريبي من اللوحة: ما نرجّع المقهى التجريبي
  const settings = await db.appSettings.findUnique({ where: { id: "main" } }).catch(() => null);
  if (settings?.demoMode === false) return;
  const ownerPin = process.env.DEMO_OWNER_PIN, baristaPin = process.env.DEMO_BARISTA_PIN;
  if (!/^\d{4,8}$/.test(ownerPin ?? "") || !/^\d{4,8}$/.test(baristaPin ?? "")) {
    console.log("seed-demo: DEMO_OWNER_PIN و DEMO_BARISTA_PIN لازم تكون أرقام ٤ إلى ٨. ما انضاف المقهى.");
    return;
  }
  const cafe = await db.cafe.create({ data: { slug: "almarkaz", name: "قهوة المِركاز", district: "العليا، الرياض", status: "approved", approvedAt: new Date() } });
  await db.staff.createMany({
    data: [
      { cafeId: cafe.id, name: "صاحب المقهى", phone: "0500000001", role: "owner", pinHash: hashPin(ownerPin) },
      { cafeId: cafe.id, name: "الباريستا", phone: "0500000002", role: "barista", pinHash: hashPin(baristaPin) },
    ],
  });
  const menu = [
    ["قهوة اليوم", 13, 0], ["أمريكانو", 13, 0], ["لاتيه", 17, 0], ["كورتادو", 16, 0],
    ["فلات وايت", 17, 0], ["سبانش لاتيه", 19, 0], ["V60", 18, 0], ["لاتيه الهيل", 20, 3, true],
  ];
  const ids = {};
  for (let i = 0; i < menu.length; i++) {
    const [name, price, extra, custom] = menu[i];
    ids[name] = (await db.menuItem.create({ data: { cafeId: cafe.id, name, priceHalalas: price * 100, surchargeHalalas: extra * 100, custom: !!custom, sort: i } })).id;
  }
  const pick = (...n) => n.map((x) => ({ menuItemId: ids[x] }));
  const classic = () => pick("قهوة اليوم", "أمريكانو", "لاتيه", "كورتادو", "فلات وايت", "لاتيه الهيل");
  await db.package.create({ data: { cafeId: cafe.id, title: "قهوة اليوم", cups: 20, priceHalalas: 18000, normalCupHalalas: 1300, sort: 0, items: { create: pick("قهوة اليوم", "أمريكانو") } } });
  await db.package.create({ data: { cafeId: cafe.id, title: "الكلاسيك", cups: 20, priceHalalas: 26000, normalCupHalalas: 1700, sort: 1, items: { create: classic() } } });
  await db.package.create({ data: { cafeId: cafe.id, title: "الكلاسيك", cups: 30, priceHalalas: 36000, normalCupHalalas: 1700, sort: 2, items: { create: classic() } } });
  console.log("seed-demo: انضاف المقهى التجريبي /c/almarkaz");
}

main().finally(() => db.$disconnect());
