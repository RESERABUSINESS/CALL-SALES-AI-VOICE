import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { num, sar } from "@/lib/format";
import { itemsText, RULES } from "@/lib/views";
import JoinFlow from "@/components/JoinFlow";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: { slug: string; packageId: string } }) {
  const pkg = await db.package.findUnique({
    where: { id: params.packageId },
    include: { cafe: true, items: { include: { menuItem: true } } },
  });
  if (!pkg || pkg.cafe.slug !== params.slug || !pkg.active) notFound();
  const customer = await currentCustomer();
  const items = pkg.items.map((i) => i.menuItem).sort((a, b) => a.sort - b.sort);

  return (
    <main className="page narrow">
      <div className="top">
        <Link className="brand" href="/">نجد باي</Link>
        <Link className="btn btn-ghost btn-sm" href={`/c/${pkg.cafe.slug}`}>رجوع للباقات</Link>
      </div>
      <div className="card stack">
        <div className="muted small">{pkg.cafe.name}</div>
        <h1 style={{ fontSize: "1.25rem" }}>{pkg.title} · {num(pkg.cups)} كوب</h1>
        <p><b className="num">{sar(pkg.priceHalalas)}</b> شهريًا · تقدر توقف التجديد أي وقت</p>
        <p className="small"><b>يشمل: </b>{itemsText(items)}</p>
        <p className="muted small">{RULES}</p>
      </div>
      <JoinFlow packageId={pkg.id} amount={sar(pkg.priceHalalas)} customerName={customer?.name ?? null} />
    </main>
  );
}
