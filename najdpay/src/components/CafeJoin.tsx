"use client";
// تسجيل مقهى جديد على خطوتين: بيانات المقهى وصاحبه، ثم رمز التحقق على الجوال.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

const toSlug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-").slice(0, 30);

export default function CafeJoin() {
  const router = useRouter();
  const [step, setStep] = useState<"details" | "code">("details");
  const [f, setF] = useState({ cafeName: "", district: "", slug: "", ownerName: "", phone: "", pin: "", pin2: "" });
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });

  async function next() {
    setErr("");
    if (!f.cafeName.trim() || !f.ownerName.trim()) return setErr("عبّ اسم المقهى واسمك.");
    if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(f.slug)) return setErr("رابط المقهى بالإنجليزي: حروف صغيرة وأرقام وشرطة، من 3 إلى 30 حرف.");
    if (!/^\d{4,8}$/.test(f.pin)) return setErr("الرقم السري من 4 إلى 8 أرقام.");
    if (f.pin !== f.pin2) return setErr("الرقم السري وتأكيده مو متطابقين.");
    setBusy(true);
    const r = await call<{ devCode?: string; phone?: string }>("/api/auth/otp/send", "POST", { phone: f.phone });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر إرسال الرمز.");
    if (r.phone) set("phone", r.phone);
    setDevCode(r.devCode ?? null);
    setStep("code");
  }

  async function submit() {
    setErr("");
    setBusy(true);
    const r = await call("/api/staff/register", "POST", { ...f, code });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر التسجيل.");
    router.push("/cafe/menu");
    router.refresh();
  }

  return (
    <div className="auth-card">
      <div className="steps-bar" aria-hidden="true"><span className="on" /><span className={step === "code" ? "on" : ""} /></div>
      {step === "details" ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); next(); }}>
          <div>
            <h1>سجّل مقهاك</h1>
            <p className="muted small">نجهز لك قائمة وباقتين مبدئية، وتعدّلها براحتك بعد الدخول.</p>
          </div>
          <div className="field"><label htmlFor="cj-name">اسم المقهى</label><input id="cj-name" value={f.cafeName} onChange={(e) => set("cafeName", e.target.value)} placeholder="مثل: قهوة المِركاز" /></div>
          <div className="field"><label htmlFor="cj-district">الحي والمدينة</label><input id="cj-district" value={f.district} onChange={(e) => set("district", e.target.value)} placeholder="العليا، الرياض" /></div>
          <div className="field">
            <label htmlFor="cj-slug">رابط المقهى (بالإنجليزي)</label>
            <input id="cj-slug" dir="ltr" value={f.slug} onChange={(e) => set("slug", toSlug(e.target.value))} placeholder="almarkaz" autoCapitalize="none" />
            <span className="muted small" dir="ltr" style={{ textAlign: "right" }}>/c/{f.slug || "…"}</span>
          </div>
          <div className="field"><label htmlFor="cj-owner">اسمك</label><input id="cj-owner" value={f.ownerName} onChange={(e) => set("ownerName", e.target.value)} autoComplete="name" /></div>
          <div className="field"><label htmlFor="cj-phone">رقم جوالك</label><input id="cj-phone" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" value={f.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></div>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <div className="field" style={{ flex: 1 }}><label htmlFor="cj-pin">رقم سري للدخول</label><input id="cj-pin" type="password" dir="ltr" inputMode="numeric" value={f.pin} onChange={(e) => set("pin", e.target.value)} placeholder="4 إلى 8 أرقام" /></div>
            <div className="field" style={{ flex: 1 }}><label htmlFor="cj-pin2">تأكيد الرقم السري</label><input id="cj-pin2" type="password" dir="ltr" inputMode="numeric" value={f.pin2} onChange={(e) => set("pin2", e.target.value)} /></div>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy}>{busy ? "جاري الإرسال…" : "التالي: تحقق من الجوال"}</button>
        </form>
      ) : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div>
            <h1>تحقق من جوالك</h1>
            <p className="muted small">أرسلنا رمز إلى <b dir="ltr">{f.phone}</b>. <button type="button" className="link-btn small" onClick={() => setStep("details")}>رجوع</button></p>
          </div>
          <div className="field"><label htmlFor="cj-code">رمز التحقق</label><input id="cj-code" dir="ltr" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" style={{ fontSize: "1.4rem", letterSpacing: "0.4em", textAlign: "center" }} /></div>
          {devCode && <p className="hint center">نسخة تجريبية، الرمز: <b dir="ltr">{devCode}</b></p>}
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy || code.length !== 4}>{busy ? "جاري التسجيل…" : "سجّل المقهى"}</button>
        </form>
      )}
    </div>
  );
}
