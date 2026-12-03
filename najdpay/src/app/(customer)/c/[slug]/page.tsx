import LegalLinks from "@/components/LegalLinks";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { num, savingPercent } from "@/lib/format";
import PackageView from "@/components/PackageView";
import { mapLink } from "@/lib/location";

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
  if (cafe.status !== "approved") {
    return (
      <main className="page narrow">
        <div className="cafe-head">
          <div className="cafe-logo">{cafe.name.replace(/^قهوة\s+/, "").slice(0, 1)}</div>
          <div>
            <h1 style={{ fontSize: "1.3rem" }}>{cafe.name}</h1>
            {cafe.district && <p className="muted small">{cafe.district}</p>}
          </div>
        </div>
        <div className="auth-card center">
          <h2 style={{ fontSize: "1.2rem" }}>قريبًا</h2>
          <p className="muted">المقهى يجهّز باقاته، وبتقدر تشترك فيه قريب.</p>
        </div>
      </main>
    );
  }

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
      <div className="cafe-head">
        <div className="cafe-logo">{cafe.name.replace(/^قهوة\s+/, "").slice(0, 1)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: "1.3rem" }}>{cafe.name}</h1>
          {cafe.district && <p className="muted small">{cafe.district}</p>}
        </div>
        {mapLink(cafe) && (
          <a className="btn btn-sm btn-ghost" href={mapLink(cafe)!} target="_blank" rel="noopener noreferrer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
            الموقع
          </a>
        )}
      </div>
      <p className="muted small">اختر باقتك، وادفع مرة وحدة بالشهر، واعرض الرمز عند الكاونتر.</p>

      {active && (
        <div className="active-banner">
          <div>
            <b>عندك اشتراك فعّال هنا</b>
            <p className="small">باقي <b className="num">{num(active.cupsLeft)}</b> كوب. تقدر تشترك من جديد لما يخلص.</p>
          </div>
          <Link className="btn btn-sm" href="/me">اعرض الرمز</Link>
        </div>
      )}

      <div className="stack" style={{ gap: 14 }}>
        {pkgs.map((p) => {
          const items = p.items.map((i) => i.menuItem).sort((a, b) => a.sort - b.sort);
          const isCurrent = !!active && active.packageId === p.id;
          return (
            <PackageView
              key={p.id}
              title={p.title}
              cups={p.cups}
              priceHalalas={p.priceHalalas}
              normalCupHalalas={p.normalCupHalalas}
              items={items}
              best={p === best && pkgs.length > 1}
              current={isCurrent}
              action={
                active ? null : (
                  <Link className="btn btn-block" href={`/c/${cafe.slug}/join/${p.id}`}>اشترك في هذي الباقة</Link>
                )
              }
            />
          );
        })}
        {!pkgs.length && <p className="muted">المقهى ما فعّل أي باقة حاليًا.</p>}
      </div>
      <LegalLinks />
    </main>
  );
}
