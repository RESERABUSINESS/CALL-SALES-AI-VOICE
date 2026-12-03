"use client";
// دخول العميل وتسجيله في مسار واحد: رقم الجوال ← رمز التحقق ← الاسم (أول مرة بس).
import { useEffect, useRef, useState } from "react";
import { call } from "./post";

type Step = "phone" | "code" | "name";

export default function AuthFlow({ title, subtitle, onDone }: { title: string; subtitle?: string; onDone: () => void }) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [name, setName] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [via, setVia] = useState<"sms" | "whatsapp">("sms");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    setErr("");
    setBusy(true);
    const r = await call<{ devCode?: string; phone?: string; via?: "sms" | "whatsapp" }>("/api/auth/otp/send", "POST", { phone });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الإرسال.");
    if (r.phone) setPhone(r.phone);
    setDevCode(r.devCode ?? null);
    setVia(r.via === "whatsapp" ? "whatsapp" : "sms");
    setDigits(["", "", "", ""]);
    setWait(30);
    setStep("code");
    setTimeout(() => boxes.current[0]?.focus(), 50);
  }

  async function verify(code: string) {
    setErr("");
    setBusy(true);
    const r = await call<{ needsName?: boolean }>("/api/auth/otp/verify", "POST", { phone, code });
    setBusy(false);
    if (!r.ok) {
      setErr(r.error ?? "تعذر التحقق.");
      setDigits(["", "", "", ""]);
      boxes.current[0]?.focus();
      return;
    }
    if (r.needsName) setStep("name");
    else onDone();
  }

  async function saveName() {
    setErr("");
    if (!name.trim()) return setErr("اكتب اسمك.");
    setBusy(true);
    const r = await call("/api/me/name", "POST", { name });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الحفظ.");
    onDone();
  }

  function setDigit(i: number, v: string) {
    const clean = v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/\D/g, "");
    if (clean.length > 1) {
      // لصق الرمز كامل
      const all = clean.slice(0, 4).split("");
      const next = ["", "", "", ""].map((_, k) => all[k] ?? "");
      setDigits(next);
      if (all.length === 4) verify(all.join(""));
      else boxes.current[all.length]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 3) boxes.current[i + 1]?.focus();
    if (next.every((d) => d)) verify(next.join(""));
  }

  const stepIndex = step === "phone" ? 0 : step === "code" ? 1 : 2;
  // نعرض الرقم بدون الصفر بجنب +966
  const local = phone.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/\D/g, "");
  const phoneOk = /^(?:0?5\d{8}|9665\d{8}|009665\d{8})$/.test(local);

  return (
    <div className="auth-card">
      <div className="steps-bar" aria-hidden="true">
        {[0, 1, 2].map((k) => <span key={k} className={k <= stepIndex ? "on" : ""} />)}
      </div>

      {step === "phone" && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (phoneOk) send(); }}>
          <div className="auth-intro">
            <span className="auth-mark" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 18.5h3" /></svg>
            </span>
            <h1>{title}</h1>
            <p className="muted small">{subtitle ?? "نرسل لك رمز تحقق على جوالك. نفس الخطوة للدخول ولأول مرة."}</p>
          </div>
          <div className="field">
            <label htmlFor="au-phone">رقم الجوال</label>
            <div className="phone-in" dir="ltr">
              <span aria-hidden="true">🇸🇦 +966</span>
              <input id="au-phone" type="tel" inputMode="tel" placeholder="5x xxx xxxx" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus />
            </div>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block btn-lg" disabled={busy || !phoneOk}>{busy ? "جاري الإرسال…" : "أرسل رمز التحقق"}</button>
          <p className="auth-trust">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
            رقمك للدخول بس، وما نشاركه مع أحد.
          </p>
        </form>
      )}

      {step === "code" && (
        <div className="stack">
          <div className="auth-intro">
            <span className={`auth-mark${via === "whatsapp" ? " wa" : ""}`} aria-hidden="true">
              {via === "whatsapp" ? (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" /></svg>
              ) : (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z" /><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" /></svg>
              )}
            </span>
            <h1>أدخل الرمز</h1>
            <p className="muted small">
              أرسلنا رمز من 4 أرقام {via === "whatsapp" ? "على واتساب" : "برسالة نصية"} إلى <b dir="ltr">{phone}</b>
            </p>
            <button className="link-btn small" onClick={() => { setStep("phone"); setErr(""); }}>غيّر الرقم</button>
          </div>
          <div className="otp">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => { boxes.current[i] = el; }}
                value={d}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`الرقم ${i + 1}`}
                maxLength={i === 0 ? 4 : 1}
                disabled={busy}
                onChange={(e) => setDigit(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus(); }}
              />
            ))}
          </div>
          {devCode && <p className="hint center">نسخة تجريبية، الرمز: <b dir="ltr">{devCode}</b></p>}
          {err && <p className="err center" role="alert">{err}</p>}
          <p className="center small muted">
            {wait > 0 ? <>ما وصلك؟ تقدر تطلب رمز جديد بعد <b className="num">{wait}</b> ثانية</> : <button className="link-btn" onClick={send} disabled={busy}>أرسل رمز جديد</button>}
          </p>
        </div>
      )}

      {step === "name" && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
          <div className="auth-intro">
            <span className="auth-mark" aria-hidden="true">☕</span>
            <h1>أهلًا فيك</h1>
            <p className="muted small">أول مرة تستخدم نجد باي. وش نسميك؟ الاسم يطلع للباريستا وقت المسح.</p>
          </div>
          <div className="field"><label htmlFor="au-name">اسمك</label><input id="au-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" autoFocus /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block btn-lg" disabled={busy || !name.trim()}>متابعة</button>
        </form>
      )}
    </div>
  );
}
