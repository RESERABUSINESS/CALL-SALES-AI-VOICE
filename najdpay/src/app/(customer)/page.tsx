import LegalLinks from "@/components/LegalLinks";
import Link from "next/link";
import { db } from "@/lib/db";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CustomerHome() {
  const cafes = await db.cafe.findMany({
    where: { status: "approved", packages: { some: { active: true } } },
    orderBy: { name: "asc" },
    include: { _count: { select: { packages: { where: { active: true } } } } },
    take: 100,
  });

  return (
    <main className="page narrow">
      <div className="cust-hero">
        <h1 style={{ fontSize: "1.45rem" }}>قهوتك اليومية باشتراك شهري</h1>
        <p>اشترك في مقهاك المفضل، وادفع مرة وحدة بالشهر، واعرض الرمز عند الكاونتر.</p>
      </div>
      <h2 style={{ fontSize: "1.05rem" }}>المقاهي</h2>
      <div className="cafe-list">
        {cafes.map((c) => (
          <Link key={c.id} className="cafe-item" href={`/c/${c.slug}`}>
            <div className="cafe-logo" style={{ width: 44, height: 44, fontSize: "1.1rem" }}>{c.name.replace(/^قهوة\s+/, "").slice(0, 1)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{c.name}</b>
              <p className="muted small">{c.district ?? ""}{c.district ? " · " : ""}{num(c._count.packages)} باقات</p>
            </div>
            <span aria-hidden="true" className="muted">‹</span>
          </Link>
        ))}
        {!cafes.length && <p className="muted">ما فيه مقاهي متاحة للحين.</p>}
      </div>
      <LegalLinks />
    </main>
  );
}
