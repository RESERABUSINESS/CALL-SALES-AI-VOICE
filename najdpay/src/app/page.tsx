import Link from "next/link";

export default function Home() {
  return (
    <main className="page narrow">
      <div className="top"><span className="brand">نجد باي</span></div>
      <div className="card stack">
        <h1>اشتراكات القهوة الشهرية للمقاهي</h1>
        <p className="muted">العميل يدفع الشهر مقدم، والباريستا يمسح الرمز من جواله ويصرف الكوب.</p>
        <div className="row">
          <Link className="btn" href="/c/almarkaz">صفحة مقهى تجريبي</Link>
          <Link className="btn btn-ghost" href="/me">اشتراكاتي</Link>
          <Link className="btn btn-ghost" href="/cafe/login">دخول المقهى</Link>
        </div>
      </div>
    </main>
  );
}
