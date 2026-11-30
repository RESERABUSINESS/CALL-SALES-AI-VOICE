import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { num, sar, savingPercent } from "@/lib/format";
import { itemsText, RULES } from "@/lib/views";

export const dynamic = "force-dynamic";

export default async function CafePage({ params }: { params: { slug: string } }) {
  const cafe = await db.cafe.findUnique({
    where: { slug: params.slug },
    include: {
      packages: {
        where: { active: true },
        orderBy: { sort: "asc" },
        include: { items: { include: { menuItem: true } } },
      },
    },
  });
  if (!cafe) notFound();

  const customer = await currentCustomer();
  const active = customer
    ? await db.subscription.findFirst({ where: { customerId: customer.id, cafeId: cafe.id, status: "active", endsAt: { gt: new Date() }, cupsLeft: { gt: 0 } } })
    : null;

  const pkgs = cafe.packages.filter((p) => p.items.length > 0);
  const best = pkgs.reduce<(typeof pkgs)[number] | null>(
    (b, p) => (!b || savingPercent(p.priceHalalas, p.cups, p.normalCupHalalas) > savingPercent(b.priceHalalas, b.cups, b.normalCupHalalas) ? p : b),
    null,
  );

  return (
    <main className="page narrow">
      <div className="top">
        <Link className="brand" href="/">نجد باي</Link>
        <Link className="btn btn-ghost btn-sm" href="/me">اشتراكاتي</Link>
      </div>
      <div className="cafe-head">
        <div className="cafe-logo">{cafe.name.replace(/^قهوة\s+/, "").slice(0, 1)}</div>
        <div>
          <h1 style={{ fontSize: "1.3rem" }}>{cafe.name}</h1>
          {cafe.district && <p className="muted small">{cafe.district}</p>}
        </div>
      </div>
      <p className="muted small">اشترك وادفع مرة وحدة بالشهر، ووفّر على قهوتك اليومية.</p>

      {active && (
        <div className="card row" style={{ justifyContent: "space-between" }}>
          <span>عندك اشتراك فعّال: باقي <b className="num">{num(active.cupsLeft)}</b> كوب</span>
          <Link className="btn btn-sm" href="/me">اعرض الرمز</Link>
        </div>
      )}

      <div className="stack">
        {pkgs.map((p) => {
          const items = p.items.map((i) => i.menuItem).sort((a, b) => a.sort - b.sort);
          const save = savingPercent(p.priceHalalas, p.cups, p.normalCupHalalas);
          return (
            <div key={p.id} className={`pkg${p === best && pkgs.length > 1 ? " best" : ""}`}>
              <h2 style={{ fontSize: "1.1rem" }}>
                {p.title} · {num(p.cups)} كوب
                {p === best && pkgs.length > 1 && <span className="tag">الأوفر</span>}
              </h2>
              <div className="price num">{sar(p.priceHalalas)}</div>
              <div className="muted small">الكوب بـ{sar(Math.round(p.priceHalalas / p.cups))} بدل {sar(p.normalCupHalalas)}</div>
              <div className="save">{save > 0 ? `توفّر ${num(save)}٪` : ""}</div>
              <div className="incl full"><b>يشمل: </b>{itemsText(items)}</div>
              <div className="muted small full">{RULES}</div>
              <div className="full" style={{ marginTop: 6 }}>
                {active ? (
                  <button className="btn btn-block" disabled>عندك اشتراك فعّال</button>
                ) : (
                  <Link className="btn btn-block" href={`/c/${cafe.slug}/join/${p.id}`}>اشترك</Link>
                )}
              </div>
            </div>
          );
        })}
        {!pkgs.length && <p className="muted">المقهى ما فعّل أي باقة حاليًا.</p>}
      </div>
    </main>
  );
}
