import Link from "next/link";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { date, num, sar, time } from "@/lib/format";
import { itemsText } from "@/lib/views";
import { riyadhDayStart } from "@/lib/time";
import { reconcileCustomer } from "@/lib/subscriptions";
import type { SnapshotItem } from "@/lib/subscriptions";
import LoginForm from "@/components/LoginForm";
import LiveCode from "@/components/LiveCode";
import AutoRenew from "@/components/AutoRenew";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

export default async function MePage() {
  const customer = await currentCustomer();
  if (!customer) {
    return (
      <main className="page narrow login-page">
        <div className="login-pitch">
          <div className="pass-mini" aria-hidden="true">
            <span>اشتراكك</span>
            <b className="num">20</b>
            <i>كوب باقي</i>
          </div>
          <div>
            <h2>اشتراكاتك ورمزك في مكان واحد</h2>
            <p className="muted small">ادخل برقمك وشوف كم باقي لك، واعرض الرمز عند الكاونتر.</p>
          </div>
        </div>
        <LoginForm />
      </main>
    );
  }

  // دفعات معلقة مع البوابة (مثلًا العميل قفل الصفحة قبل الرجوع): نتأكد منها أول
  await reconcileCustomer(customer.id);
  const subs = await db.subscription.findMany({
    where: { customerId: customer.id, status: "active" },
    include: { cafe: true, package: { select: { normalCupHalalas: true } }, redemptions: { orderBy: { createdAt: "desc" }, take: 8 } },
    orderBy: { startsAt: "desc" },
  });
  const jobs = await db.employee.findMany({
    where: { phone: customer.phone },
    include: { company: { include: { cafe: true, items: { include: { menuItem: true } } } } },
  });
  const dayStart = riyadhDayStart();
  const usedToday = await db.employeeRedemption.groupBy({
    by: ["employeeId"],
    where: { employeeId: { in: jobs.map((j) => j.id) }, createdAt: { gte: dayStart } },
    _count: { _all: true },
  });
  const used = Object.fromEntries(usedToday.map((u) => [u.employeeId, u._count._all]));
  // «مشترك من» على البطاقة: يوم.شهر.سنة بالأرقام
  const since = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Riyadh", day: "2-digit", month: "2-digit", year: "2-digit" }).format(d).replace(/\//g, ".");
  const now = Date.now();

  return (
    <main className="page narrow">
      <div className="top">
        <h1 style={{ fontSize: "1.3rem" }}>أهلًا {customer.name || "فيك"}</h1>
        <LogoutButton kind="customer" />
      </div>
      {jobs.map((j) => {
        const c = j.company;
        const off = !j.active || c.status !== "active" || c.cafe.status !== "approved";
        const left = Math.max(0, c.dailyLimit - (used[j.id] ?? 0));
        const items = c.items.map((i) => i.menuItem).sort((x, y) => x.sort - y.sort);
        return (
          <section key={j.id} className="stack">
            <LiveCode
              kind="employee"
              subscriptionId={j.id}
              cafeName={c.cafe.name}
              title={c.name}
              cups={c.dailyLimit}
              initialLeft={left}
              disabled={off}
              disabledText="قهوة الشركة موقوفة حاليًا. راجع مسؤول شركتك."
              holder={customer.name}
            />
            <div className="meta-rows">
              <div><span className="muted">يشمل</span><b>{itemsText(items)}</b></div>
              <div><span className="muted">الحد اليومي</span><b className="num">{num(c.dailyLimit)} كوب</b></div>
              <div><span className="muted">الدفع</span><b>على الشركة</b></div>
            </div>
          </section>
        );
      })}
      {!subs.length && !jobs.length && (
        <div className="card stack">
          <p className="muted">ما عندك اشتراك فعّال.</p>
          <Link className="btn" href="/">تصفح المقاهي</Link>
        </div>
      )}
      {subs.map((s) => {
        const items = s.itemsSnapshot as SnapshotItem[];
        const expired = s.endsAt ? s.endsAt < new Date() : false;
        return (
          <section key={s.id} className="stack">
            <LiveCode
              subscriptionId={s.id}
              cafeName={s.cafe.name}
              title={s.title}
              cups={s.cups}
              initialLeft={s.cupsLeft}
              disabled={expired || s.cupsLeft <= 0}
              holder={customer.name}
              since={since(customer.createdAt)}
              daysLeft={s.endsAt ? Math.max(0, Math.ceil((s.endsAt.getTime() - now) / 86_400_000)) : null}
              // التوفير = الأكواب اللي صرفها × (سعر الكوب العادي − سعر الكوب في الباقة)
              savedHalalas={(s.cups - s.cupsLeft) * (s.package.normalCupHalalas - s.priceHalalas / s.cups)}
            />
            <div className="meta-rows">
              <div><span className="muted">يشمل</span><b>{itemsText(items)}</b></div>
              <div><span className="muted">القواعد</span><b className="small">حار أو بارد · حجم عادي</b></div>
              <div><span className="muted">{s.autoRenew ? "التجديد القادم" : "ينتهي"}</span><b className="num">{s.endsAt ? date(s.endsAt) : "—"}</b></div>
              <div><span className="muted">قيمة الباقة</span><b className="num">{sar(s.priceHalalas)}</b></div>
              <div><span className="muted">التجديد التلقائي</span><AutoRenew subscriptionId={s.id} initial={s.autoRenew} /></div>
            </div>
            <div className="card stack">
              <h2 style={{ fontSize: "1rem" }}>آخر الأكواب</h2>
              {s.redemptions.length ? (
                <ul className="stack small" style={{ listStyle: "none", padding: 0, margin: 0, gap: 6 }}>
                  {s.redemptions.map((r) => (
                    <li key={r.id} className="row" style={{ justifyContent: "space-between" }}><span>صرفت كوب</span><span className="muted">{date(r.createdAt)} · {time(r.createdAt)}</span></li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">ما صرفت أي كوب للحين. باقي {num(s.cupsLeft)} كوب.</p>
              )}
            </div>
          </section>
        );
      })}
    </main>
  );
}
