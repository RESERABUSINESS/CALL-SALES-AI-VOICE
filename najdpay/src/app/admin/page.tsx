import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { date, num } from "@/lib/format";
import AdminCafeActions from "@/components/AdminCafeActions";
import AdminLogout from "@/components/AdminLogout";
import ThemeToggle from "@/components/ThemeToggle";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

const LABEL: Record<string, [string, string]> = {
  pending: ["بانتظار الاعتماد", "low"],
  approved: ["معتمد", "ok"],
  suspended: ["موقوف", "off"],
};

export default async function AdminPage() {
  if (!isAdmin()) redirect("/admin/login");
  const cafes = await db.cafe.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      staff: { where: { role: "owner" }, take: 1 },
      _count: { select: { subscriptions: { where: { status: "active" } }, packages: { where: { active: true } } } },
    },
    take: 300,
  });
  const order = ["pending", "approved", "suspended"];
  const sorted = [...cafes].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const pending = cafes.filter((c) => c.status === "pending").length;
  const withKey = cafes.filter((c) => c.status === "approved" && c.paymentKeyEnc).length;
  const sms = env.smsConfig().provider === "taqnyat";
  const otp = env.otpConfig();
  const pay = env.paymentsProvider === "streampay";
  const ready: [boolean, string, string][] = [
    [pay, "الدفع الحقيقي (ستريم باي)", pay ? "مفعّل" : "تجريبي: PAYMENTS_PROVIDER=streampay"],
    [withKey > 0, "مقاهي رابطة ستريم باي", `${num(withKey)} مقهى معتمد`],
    [!!otp || sms, "رمز التحقق", otp ? `Authentica (${otp.method === "whatsapp" ? "واتساب" : "رسائل"})` : sms ? "تقنيات" : "ينطبع في السجل بس: OTP_PROVIDER=authentica و AUTHENTICA_API_KEY"],
    [sms, "رسائل تذكير التجديد", sms ? "تقنيات" : "متوقفة لين يتفعّل مزود رسائل نصية (تقنيات)"],
    [!env.demoMode, "الوضع التجريبي", env.demoMode ? "شغّال: يطفى آخر شي بعد ما تجهز الرسائل والدفع" : "مطفي"],
  ];

  return (
    <main className="page">
      <div className="top">
        <div>
          <h1 style={{ fontSize: "1.4rem" }}>لوحة المشرف</h1>
          <p className="muted small">{num(cafes.length)} مقهى · {num(pending)} بانتظار الاعتماد</p>
        </div>
        <div className="row"><ThemeToggle /><AdminLogout /></div>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: "1.02rem", marginBottom: 8 }}>جاهزية الإطلاق</h2>
        {ready.map(([ok, label, note]) => (
          <div key={label} className="row small" style={{ justifyContent: "space-between", padding: "6px 0", borderTop: "1px solid var(--line)" }}>
            <span>{ok ? "✅" : "⏳"} {label}</span>
            <span className="muted">{note}</span>
          </div>
        ))}
      </div>
      <div className="card">
        {sorted.map((c) => {
          const owner = c.staff[0];
          const [label, cls] = LABEL[c.status] ?? [c.status, "off"];
          return (
            <div key={c.id} className="admin-row">
              <div>
                <div className="row" style={{ gap: 8 }}>
                  <b>{c.name}</b>
                  <span className={`pill ${cls}`}>{label}</span>
                </div>
                <p className="muted small">
                  {c.district ?? "بدون عنوان"} · <span dir="ltr">/c/{c.slug}</span> · سجّل {date(c.createdAt)}
                </p>
              </div>
              <div className="small">
                <div>{owner ? <>{owner.name} · <span dir="ltr">{owner.phone}</span></> : <span className="muted">بدون صاحب مقهى</span>}</div>
                <div className="muted">{num(c._count.packages)} باقات ظاهرة · {num(c._count.subscriptions)} مشترك نشط{c.paymentAccount ? <> · ستريم باي <span dir="ltr">{c.paymentAccount}</span></> : <> · <span style={{ color: "var(--saffron)" }}>ما ربط ستريم باي</span></>}</div>
              </div>
              <AdminCafeActions id={c.id} status={c.status} keyMask={c.paymentAccount ?? ""} />
            </div>
          );
        })}
        {!cafes.length && <p className="muted">ما فيه مقاهي للحين.</p>}
      </div>
    </main>
  );
}
