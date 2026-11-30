"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function JoinFlow({ packageId, amount, customerName }: { packageId: string; amount: string; customerName: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp" | "pay">(customerName ? "pay" : "phone");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    setErr("");
    if (!name.trim()) return setErr("اكتب اسمك.");
    setBusy(true);
    const r = await call<{ devCode?: string }>("/api/auth/otp/send", "POST", { phone });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الإرسال.");
    setDevCode(r.devCode ?? null);
    setStep("otp");
  }

  async function verify() {
    setErr("");
    setBusy(true);
    const r = await call("/api/auth/otp/verify", "POST", { phone, code, name });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر التحقق.");
    setStep("pay");
    router.refresh();
  }

  async function pay() {
    setErr("");
    setBusy(true);
    const r = await call<{ redirect?: string }>("/api/checkout", "POST", { packageId });
    setBusy(false);
    if (!r.ok || !r.redirect) return setErr(r.error ?? "تعذر بدء الدفع.");
    router.push(r.redirect);
  }

  return (
    <div className="card stack">
      {step === "phone" && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div className="field"><label htmlFor="jn-name">اسمك</label><input id="jn-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" /></div>
          <div className="field"><label htmlFor="jn-phone">رقم الجوال</label><input id="jn-phone" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy}>أرسل رمز التحقق</button>
        </form>
      )}
      {step === "otp" && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); verify(); }}>
          <p>أرسلنا رمز من ٤ أرقام إلى <b dir="ltr">{phone}</b></p>
          <div className="field"><label htmlFor="jn-code">رمز التحقق</label><input id="jn-code" dir="ltr" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" /></div>
          {devCode && <p className="hint">بيئة التطوير، الرمز: {devCode}</p>}
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy}>تحقق</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { setStep("phone"); setCode(""); }}>غيّر الرقم</button>
        </form>
      )}
      {step === "pay" && (
        <div className="stack">
          {customerName && <p>أهلًا {customerName}</p>}
          <p>المبلغ <b className="num">{amount}</b>، وينزل في حساب المقهى مباشرة.</p>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-block" disabled={busy} onClick={pay}>ادفع واشترك</button>
        </div>
      )}
    </div>
  );
}
