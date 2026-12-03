import LegalLinks from "@/components/LegalLinks";
import Link from "next/link";
import { db } from "@/lib/db";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

const STEPS: [string, string][] = [
  ["اختر مقهاك وباقتك", "عدد أكواب شهري بسعر أقل من سعر الكوب العادي."],
  ["ادفع مرة وحدة بالشهر", "دفع إلكتروني آمن، والمبلغ ينزل في حساب المقهى مباشرة."],
  ["اعرض الرمز عند الكاونتر", "الباريستا يمسحه ويصرف لك كوبك، وتشوف كم باقي لك."],
];

const FOR_CAFES: [string, string][] = [
  ["دخل مقدّم كل شهر", "المشترك يدفع أول الشهر، والفلوس تنزل في حساب المقهى مباشرة."],
  ["مسح من جوال المحل", "بدون أجهزة. الباريستا يمسح رمز المشترك من الجوال."],
  ["قهوة الشركات", "اربط موظفين شركة بحد يومي، وفاتورة وحدة للشركة."],
];

export default async function CustomerHome() {
  const cafes = await db.cafe.findMany({
    where: { status: "approved", packages: { some: { active: true } } },
    orderBy: { name: "asc" },
    include: { _count: { select: { packages: { where: { active: true } } } } },
    take: 100,
  });

  return (
    <main className="page narrow home">
      <section className="hero">
        <div className="hero-mesh" aria-hidden="true" />
        <div className="hero-copy">
          <span className="hero-chip">اشتراكات القهوة الشهرية</span>
          <h1>قهوتك اليومية، باشتراك شهري أوفر</h1>
          <p>اشترك في مقهاك المفضل، وادفع مرة وحدة بالشهر، واعرض الرمز عند الكاونتر. بدون كاش ولا بطاقة كل مرة.</p>
          <div className="hero-cta">
            <a className="btn btn-lg hero-btn" href="#cafes">تصفح المقاهي ←</a>
            <Link className="btn btn-lg hero-ghost" href="/me">اشتراكاتي</Link>
          </div>
        </div>
        {/* بطاقة توضيحية بأسلوب لوحة التحكم: كم باقي في الباقة واستهلاك الأسبوع */}
        <div className="hero-card" aria-hidden="true">
          <div className="hc-top">
            <span>باقة الشهر · قهوة المقهى</span>
            <span className="hc-up">وفّرت <bdi dir="ltr">22%</bdi></span>
          </div>
          <div className="hc-num num">16 <small>كوب باقي من 20</small></div>
          <div className="hc-bars">
            {[30, 45, 25, 60, 80, 70, 95].map((h, i) => <i key={i} style={{ height: `${h}%` }} className={i >= 4 ? "on" : ""} />)}
          </div>
          <div className="hc-foot">
            <span className="num">آخر 7 أيام</span>
            <span className="hc-btn">اعرض الرمز</span>
          </div>
        </div>
      </section>

      <section className="stack" aria-labelledby="how">
        <h2 id="how" className="sec-title">كيف يشتغل؟</h2>
        <ol className="how">
          {STEPS.map(([t, d], i) => (
            <li key={t}>
              <span className="how-n num">{num(i + 1)}</span>
              <div><b>{t}</b><p className="muted small">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="stack" aria-labelledby="cafes">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 id="cafes" className="sec-title">المقاهي</h2>
          {cafes.length > 0 && <span className="muted small">{num(cafes.length)} مقهى</span>}
        </div>
        <div className="cafe-list">
          {cafes.map((c) => (
            <Link key={c.id} className="cafe-item" href={`/c/${c.slug}`}>
              <div className="cafe-logo" style={{ width: 48, height: 48, fontSize: "1.15rem" }}>{c.name.replace(/^قهوة\s+/, "").slice(0, 1)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{c.name}</b>
                <p className="muted small">{c.district ?? ""}{c.district ? " · " : ""}{num(c._count.packages)} باقات</p>
              </div>
              <span className="cafe-go" aria-hidden="true">‹</span>
            </Link>
          ))}
          {!cafes.length && (
            <div className="empty">
              <b>المقاهي جاية قريب</b>
              <p className="muted small">نضيف المقاهي أول بأول. ارجع لنا بعد كم يوم.</p>
            </div>
          )}
        </div>
      </section>

      <section className="for-cafes" aria-labelledby="for-cafes">
        <span className="hero-chip">لأصحاب المقاهي</span>
        <h2 id="for-cafes">عندك مقهى؟ خل زبائنك يشتركون</h2>
        <ul>
          {FOR_CAFES.map(([t, d]) => (
            <li key={t}><b>{t}</b><span>{d}</span></li>
          ))}
        </ul>
        <div className="hero-cta">
          <Link className="btn btn-lg fc-btn" href="/cafe/join">سجّل مقهاك</Link>
          <Link className="btn btn-lg fc-ghost" href="/cafe/login">دخول المقهى</Link>
        </div>
      </section>

      <LegalLinks />
    </main>
  );
}
