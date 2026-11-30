import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { sar } from "@/lib/format";
import PackageView from "@/components/PackageView";
import JoinFlow from "@/components/JoinFlow";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: { slug: string; packageId: string } }) {
  const pkg = await db.package.findUnique({
    where: { id: params.packageId },
    include: { cafe: true, items: { include: { menuItem: true } } },
  });
  if (!pkg || pkg.cafe.slug !== params.slug || !pkg.active || pkg.cafe.status !== "approved") notFound();
  const customer = await currentCustomer();
  const items = pkg.items.map((i) => i.menuItem).sort((a, b) => a.sort - b.sort);

  return (
    <main className="page narrow">
      <Link className="small" href={`/c/${pkg.cafe.slug}`} style={{ fontWeight: 700, textDecoration: "none" }}>→ رجوع للباقات</Link>
      <p className="muted small">{pkg.cafe.name}</p>
      <PackageView title={pkg.title} cups={pkg.cups} priceHalalas={pkg.priceHalalas} normalCupHalalas={pkg.normalCupHalalas} items={items} />
      <JoinFlow packageId={pkg.id} amount={sar(pkg.priceHalalas)} customerName={customer?.name ?? null} />
    </main>
  );
}
