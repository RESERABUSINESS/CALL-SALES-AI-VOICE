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
    const r = await call<{ devCode?: string; phone?: string }>("/api/auth/otp/send", "POST", { phone });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الإرسال.");
    if (r.phone) setPhone(r.phone);
    setDevCode(r.devCode ?? null);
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

  return (
    <div className="auth-card">
      <div className="steps-bar" aria-hidden="true">
        {[0, 1, 2].map((k) => <span key={k} className={k <= stepIndex ? "on" : ""} />)}
      </div>

      {step === "phone" && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div>
            <h1>{title}</h1>
            <p className="muted small">{subtitle ?? "نرسل لك رمز تحقق على جوالك. نفس الخطوة للدخول ولأول مرة."}</p>
          </div>
          <div className="field">
            <label htmlFor="au-phone">رقم الجوال</label>
            <input id="au-phone" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ fontSize: "1.15rem", padding: "13px 14px" }} />
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy || phone.trim().length < 9}>{busy ? "جاري الإرسال…" : "أرسل رمز التحقق"}</button>
        </form>
      )}

      {step === "code" && (
        <div className="stack">
          <div>
            <h1>أدخل الرمز</h1>
            <p className="muted small">أرسلنا رمز من ٤ أرقام إلى <b dir="ltr">{phone}</b> <button className="link-btn small" onClick={() => { setStep("phone"); setErr(""); }}>غيّر الرقم</button></p>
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
          <div>
            <h1>أهلًا فيك</h1>
            <p className="muted small">أول مرة تستخدم نجد باي. وش نسميك؟ الاسم يطلع للباريستا وقت المسح.</p>
          </div>
          <div className="field"><label htmlFor="au-name">اسمك</label><input id="au-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" autoFocus /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy}>متابعة</button>
        </form>
      )}
    </div>
  );
}
