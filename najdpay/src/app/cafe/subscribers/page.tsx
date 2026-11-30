import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import { date, num } from "@/lib/format";
import StaffShell from "@/components/StaffShell";

export const dynamic = "force-dynamic";

export default async function Subscribers() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  const subs = await db.subscription.findMany({
    where: { cafeId: staff.cafeId, status: "active" },
    include: { customer: true },
    orderBy: { endsAt: "asc" },
    take: 500,
  });
  const now = new Date();

  return (
    <StaffShell cafeName={staff.cafe.name} cafeStatus={staff.cafe.status} staffName={staff.name} role={staff.role} current="subs">
      <div className="table-wrap">
        <table>
          <thead><tr><th>الاسم</th><th>الجوال</th><th>الباقة</th><th>المتبقي</th><th>ينتهي</th><th>الحالة</th></tr></thead>
          <tbody>
            {subs.map((s) => {
              const expired = s.endsAt ? s.endsAt < now : false;
              const st = expired ? ["off", "منتهي"] : !s.autoRenew ? ["off", "ما يتجدد"] : s.cupsLeft <= 3 ? ["low", "قارب يخلص"] : ["ok", "نشط"];
              return (
                <tr key={s.id}>
                  <td>{s.customer.name || "عميل"}</td>
                  <td dir="ltr" style={{ textAlign: "right" }}>{staff.role === "owner" ? s.customer.phone : `${s.customer.phone.slice(0, 3)}•••${s.customer.phone.slice(-2)}`}</td>
                  <td>{s.title} · {num(s.cups)}</td>
                  <td className="num">{num(s.cupsLeft)} كوب</td>
                  <td>{s.endsAt ? date(s.endsAt) : "—"}</td>
                  <td><span className={`pill ${st[0]}`}>{st[1]}</span></td>
                </tr>
              );
            })}
            {!subs.length && <tr><td colSpan={6} className="muted">ما فيه مشتركين للحين. شارك رابط صفحة المقهى مع عملائك.</td></tr>}
          </tbody>
        </table>
      </div>
    </StaffShell>
  );
}
