"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    setErr(""); setBusy(true);
    const r = await call<{ devCode?: string }>("/api/auth/otp/send", "POST", { phone });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الإرسال.");
    setDevCode(r.devCode ?? null); setStep("otp");
  }
  async function verify() {
    setErr(""); setBusy(true);
    const r = await call("/api/auth/otp/verify", "POST", { phone, code, name });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر التحقق.");
    router.refresh();
  }

  return (
    <div className="card stack">
      <h1 style={{ fontSize: "1.2rem" }}>ادخل برقم جوالك</h1>
      {step === "phone" ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div className="field"><label htmlFor="lg-phone">رقم الجوال</label><input id="lg-phone" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy}>أرسل رمز التحقق</button>
        </form>
      ) : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); verify(); }}>
          <div className="field"><label htmlFor="lg-code">رمز التحقق</label><input id="lg-code" dir="ltr" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" /></div>
          <div className="field"><label htmlFor="lg-name">اسمك <span className="muted small">(لو أول مرة)</span></label><input id="lg-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          {devCode && <p className="hint">بيئة التطوير، الرمز: {devCode}</p>}
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy}>دخول</button>
        </form>
      )}
    </div>
  );
}
