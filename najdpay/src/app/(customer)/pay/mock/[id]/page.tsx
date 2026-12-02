import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { currentCustomer } from "@/lib/auth";
import { sar } from "@/lib/format";
import MockPay from "@/components/MockPay";

export const dynamic = "force-dynamic";

export default async function MockPayPage({ params }: { params: { id: string } }) {
  if (env.paymentsProvider !== "mock" || !(await getSettings()).mockPayAllowed) notFound();
  const customer = await currentCustomer();
  const payment = await db.payment.findUnique({ where: { id: params.id }, include: { subscription: { include: { cafe: true } } } });
  if (!customer || !payment || payment.subscription.customerId !== customer.id) notFound();

  return (
    <main className="page narrow">
      <div className="card stack">
        <span className="hint">صفحة دفع تجريبية. ما ينخصم أي مبلغ.</span>
        <h1 style={{ fontSize: "1.2rem" }}>{payment.subscription.cafe.name}</h1>
        <p>باقة {payment.subscription.title} · <b className="num">{sar(payment.amountHalalas)}</b></p>
        <MockPay paymentId={payment.id} status={payment.status} />
      </div>
    </main>
  );
}
