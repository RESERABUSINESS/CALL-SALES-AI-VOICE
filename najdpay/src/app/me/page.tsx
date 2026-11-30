import Link from "next/link";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { date, num, sar, time } from "@/lib/format";
import { itemsText } from "@/lib/views";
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
      <main className="page narrow">
        <div className="top"><Link className="brand" href="/">نجد باي</Link></div>
        <LoginForm />
      </main>
    );
  }

  const subs = await db.subscription.findMany({
    where: { customerId: customer.id, status: "active" },
    include: { cafe: true, redemptions: { orderBy: { createdAt: "desc" }, take: 8 } },
    orderBy: { startsAt: "desc" },
  });

  return (
    <main className="page narrow">
      <div className="top">
        <Link className="brand" href="/">نجد باي</Link>
        <LogoutButton kind="customer" />
      </div>
      <h1 style={{ fontSize: "1.3rem" }}>اشتراكاتي</h1>
      {!subs.length && (
        <div className="card stack">
          <p className="muted">ما عندك اشتراك فعّال.</p>
          <Link className="btn" href="/c/almarkaz">شوف باقات المقهى التجريبي</Link>
        </div>
      )}
      {subs.map((s) => {
        const items = s.itemsSnapshot as SnapshotItem[];
        const expired = s.endsAt ? s.endsAt < new Date() : false;
        return (
          <section key={s.id} className="stack">
            <LiveCode subscriptionId={s.id} cafeName={s.cafe.name} title={s.title} cups={s.cups} initialLeft={s.cupsLeft} disabled={expired || s.cupsLeft <= 0} />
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
