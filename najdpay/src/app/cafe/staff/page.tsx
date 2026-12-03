import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import StaffShell from "@/components/StaffShell";
import TeamManager from "@/components/TeamManager";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  if (staff.role !== "owner") redirect("/cafe");
  const members = await db.staff.findMany({
    where: { cafeId: staff.cafeId },
    orderBy: [{ role: "desc" }, { active: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true, phone: true, role: true, active: true },
  });
  return (
    <StaffShell cafeName={staff.cafe.name} cafeStatus={staff.cafe.status} staffName={staff.name} role={staff.role} current="staff">
      <div>
        <h1 style={{ fontSize: "1.3rem" }}>الموظفين</h1>
        <p className="muted small">كل باريستا يدخل برقم جواله ورقمه السري من <span dir="ltr">najdpay.app/cafe/login</span>.</p>
      </div>
      <TeamManager members={members} />
    </StaffShell>
  );
}
