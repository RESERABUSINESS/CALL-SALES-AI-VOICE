import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import { num, sar } from "@/lib/format";
import { monthlyEstimate } from "@/lib/companies";
import { riyadhMonthStart, riyadhPeriod } from "@/lib/time";
import StaffShell from "@/components/StaffShell";
import NewCompany from "@/components/NewCompany";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  if (staff.role !== "owner") redirect("/cafe");
  const period = riyadhPeriod();
  const [companies, menu] = await Promise.all([
    db.company.findMany({
      where: { cafeId: staff.cafeId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { employees: { where: { active: true } } } },
        invoices: { where: { period }, take: 1 },
      },
    }),
    db.menuItem.findMany({ where: { cafeId: staff.cafeId }, orderBy: { sort: "asc" } }),
  ]);
  const monthCups = await db.employeeRedemption.groupBy({
    by: ["employeeId"],
    where: { employee: { company: { cafeId: staff.cafeId } }, createdAt: { gte: riyadhMonthStart() } },
    _count: { _all: true },
  });
  const empCompany = await db.employee.findMany({ where: { id: { in: monthCups.map((m) => m.employeeId) } }, select: { id: true, companyId: true } });
  const cupsByCompany: Record<string, number> = {};
  for (const m of monthCups) {
    const cid = empCompany.find((e) => e.id === m.employeeId)?.companyId;
    if (cid) cupsByCompany[cid] = (cupsByCompany[cid] ?? 0) + m._count._all;
  }

  return (
    <StaffShell cafeName={staff.cafe.name} cafeStatus={staff.cafe.status} staffName={staff.name} role={staff.role} current="companies">
      <div>
        <h1 style={{ fontSize: "1.3rem" }}>حسابات الشركات</h1>
        <p className="muted small">الشركة تدفع شهريًا مقدم، وموظفينها يصرفون قهوتهم اليومية بالرمز من جوالاتهم.</p>
      </div>

      <div className="stack">
        {companies.map((c) => {
          const paid = c.invoices[0];
          return (
            <Link key={c.id} href={`/cafe/companies/${c.id}`} className="company-item">
              <div style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: 8 }}>
                  <b>{c.name}</b>
                  {c.status === "paused" ? <span className="pill off">موقوف</span> : paid ? <span className="pill ok">مدفوع هذا الشهر</span> : <span className="pill low">بانتظار دفعة الشهر</span>}
                </div>
                <p className="muted small">
                  {num(c._count.employees)} موظف · حد {num(c.dailyLimit)} كوب يوميًا · {num(cupsByCompany[c.id] ?? 0)} كوب هذا الشهر
                </p>
              </div>
              <div style={{ textAlign: "left" }}>
                <b className="num">{sar(paid ? paid.amountHalalas : monthlyEstimate(c, c._count.employees))}</b>
                <p className="muted small">فاتورة الشهر</p>
              </div>
            </Link>
          );
        })}
        {!companies.length && (
          <div className="card stack">
            <b>ما فيه شركات للحين</b>
            <p className="muted small">ابدأ بالمكاتب القريبة منك. أضف الشركة تحت، وبعدها أضف موظفينها بأرقام جوالاتهم.</p>
          </div>
        )}
      </div>

      <NewCompany menu={menu.map((m) => ({ id: m.id, name: m.name }))} />
    </StaffShell>
  );
}
