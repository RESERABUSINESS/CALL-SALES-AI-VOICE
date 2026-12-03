import Link from "next/link";
import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import StaffShell from "@/components/StaffShell";

export const dynamic = "force-dynamic";

type Step = { done?: boolean; title: string; body: React.ReactNode; href?: string; cta?: string };

export default async function GuidePage() {
  const staff = await currentStaff();
  if (!staff) redirect("/cafe/login");
  const c = staff.cafe;
  const owner = staff.role === "owner";
  const [pkgs, baristas] = owner
    ? await Promise.all([
        db.package.count({ where: { cafeId: c.id, active: true, items: { some: {} } } }),
        db.staff.count({ where: { cafeId: c.id, role: "barista", active: true } }),
      ])
    : [0, 0];
  const link = `${env.appUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}/c/${c.slug}`;

  const setup: Step[] = [
    { done: pkgs > 0, title: "جهّز القائمة والباقات", body: "أضف مشروباتك بأسعارها العادية، وسوّ باقة أو أكثر (مثلًا 20 كوب بالشهر) واختر المشروبات اللي تشملها.", href: "/cafe/menu", cta: "القائمة والباقات" },
    { done: !!c.paymentKeyEnc, title: "اربط بوابة الدفع", body: "افتح حساب تاجر في ستريم باي أو ميسر باسم المقهى، وانسخ المفتاح من لوحتهم والصقه هنا. أول ما ينربط تتفعّل صفحتك تلقائي، والفلوس تنزل في حسابك مباشرة.", href: "/cafe/settings", cta: "الإعدادات والدفع" },
    { done: !!(c.mapsUrl || c.lat != null), title: "حدد موقع المقهى", body: "اضغط «حدد موقعي تلقائي» وأنت في المقهى، أو الصق رابط قوقل ماب.", href: "/cafe/settings", cta: "الموقع" },
    { done: baristas > 0, title: "أضف الباريستا", body: "كل باريستا له رقم جوال ورقم سري خاص. يقدر يمسح ويشوف المشتركين بس.", href: "/cafe/staff", cta: "الموظفين" },
    { done: c.status === "approved", title: "انشر رابط مقهاك", body: <>شارك الرابط <b dir="ltr">{link}</b> في انستقرام والواتساب، واطبعه QR على الكاونتر.</> },
  ];

  const daily: Step[] = [
    { title: "العميل يفتح «اشتراكاتي»", body: "يطلع له رمز QR يتغير كل 30 ثانية، فصورة الشاشة القديمة ما تنفع." },
    { title: "امسح الرمز", body: "من «الماسح واليوم» شغّل الكاميرا ووجهها على الرمز. يطلع لك اسم العميل والمشروبات المسموحة وكم باقي له." },
    { title: "قدّم المشروب", body: "لو طلب مشروب عليه فرق سعر (مثل حجم كبير أو مشروب أغلى) يدفع الفرق عند الكاشير." },
    { title: "كوب كل 15 دقيقة", body: "نفس العميل ما يقدر يصرف كوبين ورا بعض. لو مسحته بدري يطلع لك كم باقي من الوقت." },
  ];

  const done = setup.filter((s) => s.done).length;

  return (
    <StaffShell cafeName={c.name} cafeStatus={c.status} staffName={staff.name} role={staff.role} current="guide">
      <div>
        <h1 style={{ fontSize: "1.3rem" }}>طريقة التشغيل</h1>
        <p className="muted small">{owner ? "خطوات تجهيز المقهى مرة وحدة، وبعدها الشغل اليومي." : "كيف تصرف أكواب المشتركين."}</p>
      </div>

      {owner && (
        <section className="set-card">
          <div className="set-head">
            <div><h2>تجهيز المقهى</h2><p>{done} من {setup.length} جاهزة</p></div>
          </div>
          <div className="ready-bar" aria-hidden="true"><i style={{ width: `${(done / setup.length) * 100}%` }} /></div>
          <ol className="guide-list">
            {setup.map((s, i) => (
              <li key={s.title} className={s.done ? "ok" : ""}>
                <span className="ready-dot" aria-hidden="true">{s.done ? "✓" : i + 1}</span>
                <div>
                  <b>{s.title}</b>
                  <p className="muted small">{s.body}</p>
                </div>
                {s.href && !s.done && <Link className="btn btn-sm btn-ghost" href={s.href}>{s.cta}</Link>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="set-card">
        <div className="set-head"><div><h2>الشغل اليومي عند الكاونتر</h2><p>تحتاج جوال أو آيباد فيه كاميرا.</p></div></div>
        <ol className="guide-list">
          {daily.map((s, i) => (
            <li key={s.title}>
              <span className="ready-dot" aria-hidden="true">{i + 1}</span>
              <div><b>{s.title}</b><p className="muted small">{s.body}</p></div>
            </li>
          ))}
        </ol>
        <Link className="btn" href="/cafe" style={{ alignSelf: "flex-start" }}>افتح الماسح</Link>
      </section>

      {owner && (
        <section className="set-card">
          <div className="set-head"><div><h2>أسئلة سريعة</h2></div></div>
          <div className="faq">
            <details><summary>متى توصلني الفلوس؟</summary><p className="muted small">المبلغ ينزل في حسابك عند بوابة الدفع مباشرة وقت ما يدفع العميل، والتحويل لبنكك حسب جدول البوابة.</p></details>
            <details><summary>وش يصير لو الباريستا ترك الشغل؟</summary><p className="muted small">من «الموظفين» اضغط إيقاف، ويطلع من حسابه على طول.</p></details>
            <details><summary>أقدر أغيّر سعر الباقة؟</summary><p className="muted small">إيه، من «القائمة والباقات». السعر الجديد يطبق على الاشتراكات الجديدة بس، والمشترك الحالي يكمل باقته.</p></details>
            <details><summary>العميل يبي يسترد فلوسه؟</summary><p className="muted small">راجع <Link href="/legal/refund">سياسة الاسترداد</Link>. الاسترداد يتم من لوحة بوابة الدفع حقتك.</p></details>
          </div>
        </section>
      )}
    </StaffShell>
  );
}
