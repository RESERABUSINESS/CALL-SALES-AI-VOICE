import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import { date, num, sar } from "@/lib/format";
import { monthlyEstimate, monthUsage } from "@/lib/companies";
import { riyadhPeriod, WORK_DAYS } from "@/lib/time";
import StaffShell from "@/components/StaffShell";
import CompanyManager from "@/components/CompanyManager";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: { id: string } }) {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  if (staff.role !== "owner") redirect("/cafe");
  const company = await db.company.findUnique({
    where: { id: params.id },
    include: { employees: { orderBy: { createdAt: "asc" } }, items: true, invoices: { orderBy: { period: "desc" }, take: 6 } },
  });
  if (!company || company.cafeId !== staff.cafeId) notFound();
  const menu = await db.menuItem.findMany({ where: { cafeId: staff.cafeId }, orderBy: { sort: "asc" } });
  const usage = await monthUsage(company.id);
  const active = company.employees.filter((e) => e.active).length;
  const period = riyadhPeriod();
  const paidThisMonth = company.invoices.find((i) => i.period === period);
  const monthCups = Object.values(usage).reduce((a, b) => a + b, 0);

  return (
    <StaffShell cafeName={staff.cafe.name} cafeStatus={staff.cafe.status} staffName={staff.name} role={staff.role} current="companies">
      <Link className="small" href="/cafe/companies" style={{ fontWeight: 700, textDecoration: "none" }}>→ كل الشركات</Link>
      <div className="kpis">
        <div className="kpi main"><span>فاتورة هذا الشهر</span><strong className="num">{sar(paidThisMonth ? paidThisMonth.amountHalalas : monthlyEstimate(company, active))}</strong></div>
        <div className="kpi"><span>موظفين فعّالين</span><strong className="num">{num(active)}</strong></div>
        <div className="kpi"><span>أكواب هذا الشهر</span><strong className="num">{num(monthCups)}</strong></div>
        <div className="kpi"><span>دفعة الشهر</span><strong style={{ fontSize: "1.1rem" }}>{paidThisMonth ? `مستلمة ${date(paidThisMonth.paidAt)}` : "لسا ما وصلت"}</strong></div>
      </div>
      <CompanyManager
        company={{
          id: company.id,
          name: company.name,
          contactName: company.contactName ?? "",
          contactPhone: company.contactPhone ?? "",
          dailyLimit: company.dailyLimit,
          cupPrice: company.cupPriceHalalas / 100,
          status: company.status,
          itemIds: company.items.map((i) => i.menuItemId),
        }}
        menu={menu.map((m) => ({ id: m.id, name: m.name }))}
        employees={company.employees.map((e) => ({ id: e.id, name: e.name, phone: e.phone, active: e.active, month: usage[e.id] ?? 0 }))}
        paidThisMonth={!!paidThisMonth}
        workDays={WORK_DAYS}
        history={company.invoices.map((i) => ({ period: i.period, amount: sar(i.amountHalalas), employees: i.employees }))}
      />
    </StaffShell>
  );
}
