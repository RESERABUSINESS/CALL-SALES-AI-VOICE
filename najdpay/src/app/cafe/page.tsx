import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import { num, sar, time } from "@/lib/format";
import StaffShell from "@/components/StaffShell";
import Scanner from "@/components/Scanner";

export const dynamic = "force-dynamic";

function riyadhDayStart(now = new Date()) {
  // بداية اليوم بتوقيت الرياض (UTC+3، بدون توقيت صيفي)
  const r = new Date(now.getTime() + 3 * 3600e3);
  r.setUTCHours(0, 0, 0, 0);
  return new Date(r.getTime() - 3 * 3600e3);
}

export default async function CafeHome() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  const cafeId = staff.cafeId;
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 864e5);

  const [activeCount, today, revenue, recent] = await Promise.all([
    db.subscription.count({ where: { cafeId, status: "active", endsAt: { gt: now } } }),
    db.redemption.count({ where: { subscription: { cafeId }, createdAt: { gte: riyadhDayStart(now) } } }),
    db.payment.aggregate({ where: { status: "paid", paidAt: { gte: monthAgo }, subscription: { cafeId } }, _sum: { amountHalalas: true } }),
    db.redemption.findMany({
      where: { subscription: { cafeId } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { subscription: { include: { customer: true } } },
    }),
  ]);

  return (
    <StaffShell cafeName={staff.cafe.name} cafeStatus={staff.cafe.status} staffName={staff.name} role={staff.role} current="scan">
      <div className="kpis">
        {staff.role === "owner" && <div className="kpi main"><span>دخل مقدم آخر 30 يوم</span><strong className="num">{sar(revenue._sum.amountHalalas ?? 0)}</strong></div>}
        <div className="kpi"><span>مشتركين نشطين</span><strong className="num">{num(activeCount)}</strong></div>
        <div className="kpi"><span>أكواب منصرفة اليوم</span><strong className="num">{num(today)}</strong></div>
      </div>
      <Scanner />
      <div className="card stack">
        <h2 style={{ fontSize: "1rem" }}>آخر الأكواب المنصرفة</h2>
        {recent.length ? (
          <ul className="stack small" style={{ listStyle: "none", padding: 0, margin: 0, gap: 6 }}>
            {recent.map((r) => (
              <li key={r.id} className="row" style={{ justifyContent: "space-between" }}>
                <span>{r.subscription.customer.name || "عميل"} · {r.subscription.title}</span>
                <span className="muted">{time(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">ما فيه أكواب منصرفة للحين.</p>
        )}
      </div>
    </StaffShell>
  );
}
