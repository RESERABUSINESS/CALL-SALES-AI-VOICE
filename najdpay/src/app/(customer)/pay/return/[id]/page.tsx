// العميل يرجع هنا من صفحة البوابة. نتأكد من البوابة نفسها قبل ما نفعّل الاشتراك.
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentCustomer } from "@/lib/auth";
import { confirmPayment } from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

export default async function PayReturn({ params, searchParams }: { params: { id: string }; searchParams: { f?: string } }) {
  const customer = await currentCustomer();
  const payment = await db.payment.findUnique({ where: { id: params.id }, include: { subscription: { include: { cafe: true } } } });
  if (!customer || !payment || payment.subscription.customerId !== customer.id) notFound();

  let status: "paid" | "pending" | "failed" = "pending";
  try {
    status = await confirmPayment(payment.id);
  } catch (e) {
    console.error("confirm failed", e);
  }
  if (status === "paid") redirect("/me?new=1");
  // رجع من صفحة الفشل في البوابة وما لقينا دفعة: نعرض إن الدفع ما تم (ونظل نتأكد لاحقًا لو وصل متأخر)
  if (status === "pending" && searchParams.f === "1") status = "failed";

  return (
    <main className="page narrow">
      {status === "pending" ? (
        <div className="auth-card center">
          <meta httpEquiv="refresh" content="4" />
          <div className="spinner" style={{ width: 34, height: 34, borderRadius: "50%", border: "3px solid var(--line)", borderTopColor: "var(--accent)", margin: "8px auto" }} />
          <h1>نتأكد من الدفع</h1>
          <p className="muted small">لحظات وتنفتح لك صفحة اشتراكك. لو الدفع ما كمل، ارجع لصفحة المقهى وجرّب مرة ثانية.</p>
          <Link className="btn btn-ghost btn-block" href={`/c/${payment.subscription.cafe.slug}`}>رجوع لصفحة المقهى</Link>
        </div>
      ) : (
        <div className="auth-card center">
          <h1>الدفع ما تم</h1>
          <p className="muted small">ما انخصم أي مبلغ للاشتراك. تقدر ترجع وتجرّب مرة ثانية.</p>
          <Link className="btn btn-block" href={`/c/${payment.subscription.cafe.slug}`}>رجوع لصفحة المقهى</Link>
        </div>
      )}
    </main>
  );
}
