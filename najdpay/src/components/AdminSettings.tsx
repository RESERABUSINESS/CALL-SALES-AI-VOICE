"use client";
// إعدادات التشغيل من لوحة المشرف: الوضع التجريبي، قناة رمز التحقق، وتذكير التجديد.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

type Values = { demoMode: boolean; otpMethod: "sms" | "whatsapp"; remindersOn: boolean; remindDays: number; remindCups: number };

export default function AdminSettings({
  initial, authentica, taqnyat, demoCafe,
}: { initial: Values; authentica: boolean; taqnyat: boolean; demoCafe: boolean }) {
  const router = useRouter();
  const [v, setV] = useState<Values>(initial);
  const [saved, setSaved] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);

  const set = <K extends keyof Values>(k: K, val: Values[K]) => { setMsg(null); setV({ ...v, [k]: val }); };

  async function save() {
    // إطفاء الوضع التجريبي يقفل الدفع الوهمي، فنتأكد أول
    if (saved.demoMode && !v.demoMode && !confirmDemo) return setConfirmDemo(true);
    setBusy(true); setMsg(null);
    const r = await call("/api/admin/settings", "PATCH", v);
    setBusy(false); setConfirmDemo(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "تعذر الحفظ." });
    setSaved(v);
    setMsg({ ok: true, text: "انحفظت الإعدادات. تطبق خلال ثواني." });
    router.refresh();
  }

  async function deleteDemo() {
    setBusy(true); setMsg(null);
    const r = await call<{ deleted?: number }>("/api/admin/demo-cafe", "DELETE");
    setBusy(false); setConfirmDelete(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "تعذر الحذف." });
    setMsg({ ok: true, text: "انحذف المقهى التجريبي." });
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="set-card">
        <div className="set-head">
          <div>
            <h2>الوضع التجريبي</h2>
            <p>الدفع وهمي، ورمز التحقق يطلع على الشاشة، ويظهر شريط «نسخة تجريبية» فوق الموقع.</p>
          </div>
          <label className="switch-row">
            <span className="sr-only">الوضع التجريبي</span>
            <input type="checkbox" checked={v.demoMode} onChange={(e) => set("demoMode", e.target.checked)} />
          </label>
        </div>
        {v.demoMode ? (
          <p className="set-note warn">وهو شغّال أي أحد يقدر يدخل بأي رقم لأن الرمز يطلع على الشاشة. طفّه قبل ما تستقبل عملاء حقيقيين.</p>
        ) : (
          <p className="set-note">مطفي: الدخول بالرمز الحقيقي بس، والدفع عن طريق ستريم باي.</p>
        )}
        {!v.demoMode && !saved.demoMode && demoCafe && (
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="small muted">المقهى التجريبي «المِركاز» لسا موجود.</span>
            {confirmDelete ? (
              <span className="row">
                <button className="btn btn-sm" style={{ background: "var(--bad)", color: "#fff" }} disabled={busy} onClick={deleteDemo}>أكيد احذفه</button>
                <button className="btn btn-sm btn-ghost" onClick={() => setConfirmDelete(false)}>إلغاء</button>
              </span>
            ) : (
              <button className="btn btn-sm btn-ghost" onClick={() => setConfirmDelete(true)}>احذف المقهى التجريبي</button>
            )}
          </div>
        )}
      </section>

      <section className="set-card">
        <div className="set-head">
          <div>
            <h2>رمز التحقق</h2>
            <p>وين يوصل رمز الدخول للعميل والمقهى.</p>
          </div>
        </div>
        <div className="seg" role="radiogroup" aria-label="قناة رمز التحقق" style={{ maxWidth: 320 }}>
          <button type="button" role="radio" aria-checked={v.otpMethod === "sms"} aria-current={v.otpMethod === "sms" ? "page" : undefined} onClick={() => set("otpMethod", "sms")}>رسالة نصية</button>
          <button type="button" role="radio" aria-checked={v.otpMethod === "whatsapp"} aria-current={v.otpMethod === "whatsapp" ? "page" : undefined} onClick={() => set("otpMethod", "whatsapp")}>واتساب</button>
        </div>
        <p className={`set-note${authentica ? "" : " warn"}`}>
          {authentica ? "يرسله Authentica." : "Authentica مو مربوط، فالرمز يروح برسالة نصية عن طريق مزود الرسائل أو ينطبع في السجل."}
        </p>
      </section>

      <section className="set-card">
        <div className="set-head">
          <div>
            <h2>تذكير التجديد</h2>
            <p>رسالة وحدة للمشترك قبل ما تخلص باقته.</p>
          </div>
          <label className="switch-row">
            <span className="sr-only">تذكير التجديد</span>
            <input type="checkbox" checked={v.remindersOn} onChange={(e) => set("remindersOn", e.target.checked)} />
          </label>
        </div>
        <div className="set-grid" aria-disabled={!v.remindersOn}>
          <div className="field">
            <label htmlFor="st-days">قبل الانتهاء بـ</label>
            <div className="unit">
              <input id="st-days" type="number" min={1} max={7} inputMode="numeric" value={v.remindDays} disabled={!v.remindersOn}
                onChange={(e) => set("remindDays", Math.min(7, Math.max(1, Math.round(Number(e.target.value) || 1))))} />
              <span>أيام</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="st-cups">أو لما يبقى</label>
            <div className="unit">
              <input id="st-cups" type="number" min={0} max={5} inputMode="numeric" value={v.remindCups} disabled={!v.remindersOn}
                onChange={(e) => set("remindCups", Math.min(5, Math.max(0, Math.round(Number(e.target.value) || 0))))} />
              <span>أكواب</span>
            </div>
          </div>
        </div>
        <p className={`set-note${taqnyat ? "" : " warn"}`}>
          {taqnyat ? "يرسلها تقنيات." : "التذكير يحتاج تقنيات (Authentica ترسل رموز بس). لين تربطه ما ينرسل شي."}
        </p>
      </section>

      <div className="set-bar">
        {msg && <p className={msg.ok ? "ok-text small" : "err"} role="status">{msg.text}</p>}
        {confirmDemo && <p className="err small">بتطفّي الوضع التجريبي: الدفع الوهمي يتقفل والرمز ما يطلع على الشاشة. متأكد؟</p>}
        <div className="row">
          {confirmDemo && <button className="btn btn-ghost" onClick={() => { setConfirmDemo(false); }}>تراجع</button>}
          <button className="btn" disabled={busy || !dirty} onClick={save}>{busy ? "جاري الحفظ…" : confirmDemo ? "إيه، احفظ" : "احفظ الإعدادات"}</button>
        </div>
      </div>
    </div>
  );
}
