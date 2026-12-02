import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { env } from "@/lib/env";
import { num } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import AdminNav from "@/components/AdminNav";
import AdminSettings from "@/components/AdminSettings";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  if (!isAdmin()) redirect("/admin/login");
  const s = await getSettings();
  const otp = env.otpConfig();
  const taqnyat = env.smsConfig().provider === "taqnyat";
  const pay = env.paymentsProvider === "streampay";
  const [withKey, demoCafe] = await Promise.all([
    db.cafe.count({ where: { status: "approved", paymentKeyEnc: { not: null } } }),
    db.cafe.count({ where: { slug: "almarkaz" } }),
  ]);

  // اللي يتغير من Railway بس (أسرار ومزودين)، وحالته الحين
  const ready: [boolean, string, string][] = [
    [pay, "الدفع الحقيقي (ستريم باي)", pay ? "مفعّل" : "من Railway: PAYMENTS_PROVIDER=streampay"],
    [withKey > 0, "مقاهي رابطة ستريم باي", `${num(withKey)} مقهى معتمد`],
    [!!otp || taqnyat, "رمز التحقق", otp ? `Authentica (${s.otpMethod === "whatsapp" ? "واتساب" : "رسائل"})` : taqnyat ? "تقنيات" : "ينطبع في السجل بس"],
    [taqnyat, "رسائل تذكير التجديد", taqnyat ? (s.remindersOn ? "تقنيات" : "مطفية من الإعدادات") : "تحتاج تقنيات"],
    [!s.demoMode, "الوضع التجريبي", s.demoMode ? "شغّال" : "مطفي"],
  ];
  const done = ready.filter((r) => r[0]).length;

  return (
    <main className="page">
      <AdminNav current="settings" />
      <div className="set-layout">
        <AdminSettings
          initial={{ demoMode: s.demoMode, otpMethod: s.otpMethod, remindersOn: s.remindersOn, remindDays: s.remindDays, remindCups: s.remindCups }}
          authentica={!!otp}
          taqnyat={taqnyat}
          demoCafe={demoCafe > 0}
        />
        <aside className="set-card set-ready">
          <div className="set-head">
            <div>
              <h2>جاهزية الإطلاق</h2>
              <p>{num(done)} من {num(ready.length)} جاهزة</p>
            </div>
          </div>
          <div className="ready-bar" aria-hidden="true"><i style={{ width: `${(done / ready.length) * 100}%` }} /></div>
          <ul className="ready-list">
            {ready.map(([ok, label, note]) => (
              <li key={label} className={ok ? "ok" : ""}>
                <span className="ready-dot" aria-hidden="true">{ok ? "✓" : ""}</span>
                <div><b>{label}</b><span>{note}</span></div>
              </li>
            ))}
          </ul>
          <p className="set-note">المفاتيح السرية (ستريم باي، Authentica، تقنيات) تنحط في Railway بس، ما تنحفظ هنا.</p>
        </aside>
      </div>
    </main>
  );
}
