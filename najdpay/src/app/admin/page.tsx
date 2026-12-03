import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { date, num } from "@/lib/format";
import AdminCafeActions from "@/components/AdminCafeActions";
import AdminNav from "@/components/AdminNav";
import { gatewayName } from "@/lib/gateways";

export const dynamic = "force-dynamic";

const LABEL: Record<string, [string, string]> = {
  pending: ["بانتظار الاعتماد", "low"],
  approved: ["معتمد", "ok"],
  suspended: ["موقوف", "off"],
};

export default async function AdminPage() {
  if (!isAdmin()) redirect("/admin/login");
  const cafes = await db.cafe.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      staff: { where: { role: "owner" }, take: 1 },
      _count: { select: { subscriptions: { where: { status: "active" } }, packages: { where: { active: true } } } },
    },
    take: 300,
  });
  const order = ["pending", "approved", "suspended"];
  const sorted = [...cafes].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const pending = cafes.filter((c) => c.status === "pending").length;
  const active = cafes.reduce((n, c) => n + c._count.subscriptions, 0);
  const approved = cafes.filter((c) => c.status === "approved").length;
  const noKey = cafes.filter((c) => c.status === "approved" && !c.paymentKeyEnc).length;

  return (
    <main className="page">
      <AdminNav current="cafes" />
      <div className="kpis">
        <div className="kpi main"><span>بانتظار الاعتماد</span><strong className="num">{num(pending)}</strong></div>
        <div className="kpi"><span>مقاهي معتمدة</span><strong className="num">{num(approved)}</strong></div>
        <div className="kpi"><span>ما ربطت الدفع</span><strong className="num">{num(noKey)}</strong></div>
        <div className="kpi"><span>مشتركين نشطين</span><strong className="num">{num(active)}</strong></div>
      </div>
      <div className="card">
        {sorted.map((c) => {
          const owner = c.staff[0];
          const [label, cls] = LABEL[c.status] ?? [c.status, "off"];
          return (
            <div key={c.id} className="admin-row">
              <div>
                <div className="row" style={{ gap: 8 }}>
                  <b>{c.name}</b>
                  <span className={`pill ${cls}`}>{label}</span>
                </div>
                <p className="muted small">
                  {c.district ?? "بدون عنوان"} · <span dir="ltr">/c/{c.slug}</span> · سجّل {date(c.createdAt)}
                </p>
              </div>
              <div className="small">
                <div>{owner ? <>{owner.name} · <span dir="ltr">{owner.phone}</span></> : <span className="muted">بدون صاحب مقهى</span>}</div>
                <div className="muted">{num(c._count.packages)} باقات ظاهرة · {num(c._count.subscriptions)} مشترك نشط{c.paymentKeyEnc ? <> · {gatewayName(c.paymentProvider) || "بوابة دفع"} <span dir="ltr">{c.paymentAccount}</span></> : <> · <span style={{ color: "var(--saffron)" }}>ما ربط الدفع</span></>}</div>
              </div>
              <AdminCafeActions id={c.id} status={c.status} />
            </div>
          );
        })}
        {!cafes.length && <p className="muted">ما فيه مقاهي للحين.</p>}
      </div>
    </main>
  );
}
