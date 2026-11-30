import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import StaffShell from "@/components/StaffShell";
import MenuEditor from "@/components/MenuEditor";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  if (staff.role !== "owner") redirect("/cafe");
  const [menu, packages] = await Promise.all([
    db.menuItem.findMany({ where: { cafeId: staff.cafeId }, orderBy: { sort: "asc" } }),
    db.package.findMany({ where: { cafeId: staff.cafeId }, orderBy: { sort: "asc" }, include: { items: true } }),
  ]);

  return (
    <StaffShell cafeName={staff.cafe.name} cafeStatus={staff.cafe.status} staffName={staff.name} role={staff.role} current="menu">
      <p className="muted small">
        رابط صفحة الاشتراك لعملائك: <b dir="ltr">/c/{staff.cafe.slug}</b>. أي تعديل هنا يطبق على الاشتراكات الجديدة، والاشتراكات المدفوعة تبقى على ما اشتراها العميل.
      </p>
      <MenuEditor
        menu={menu.map((m) => ({ id: m.id, name: m.name, price: m.priceHalalas / 100, surcharge: m.surchargeHalalas / 100, custom: m.custom }))}
        packages={packages.map((p) => ({ id: p.id, title: p.title, cups: p.cups, price: p.priceHalalas / 100, normal: p.normalCupHalalas / 100, active: p.active, itemIds: p.items.map((i) => i.menuItemId) }))}
      />
    </StaffShell>
  );
}
