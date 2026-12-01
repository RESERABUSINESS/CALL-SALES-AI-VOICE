"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";
import AuthFlow from "./AuthFlow";

export default function JoinFlow({ packageId, amount, customerName }: { packageId: string; amount: string; customerName: string | null }) {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(customerName !== null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function pay() {
    setErr("");
    setBusy(true);
    const r = await call<{ redirect?: string }>("/api/checkout", "POST", { packageId });
    setBusy(false);
    if (!r.ok || !r.redirect) return setErr(r.error ?? "تعذر بدء الدفع.");
    router.push(r.redirect);
  }

  if (!signedIn) {
    return (
      <AuthFlow
        title="خطوة وحدة قبل الدفع"
        subtitle="أدخل رقم جوالك عشان نربط الاشتراك فيه. لو عندك حساب، نفس الخطوة تدخلك."
        onDone={() => { setSignedIn(true); router.refresh(); }}
      />
    );
  }

  return (
    <div className="auth-card">
      <div className="steps-bar" aria-hidden="true"><span className="on" /><span className="on" /><span className="on" /></div>
      <div>
        <h1>{customerName ? `جاهز يا ${customerName}` : "جاهز للدفع"}</h1>
        <p className="muted small">المبلغ ينزل في حساب المقهى مباشرة، وتقدر توقف التجديد أي وقت.</p>
      </div>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span>المبلغ</span>
        <b className="num" style={{ fontSize: "1.3rem" }}>{amount}</b>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-block" disabled={busy} onClick={pay}>{busy ? "لحظة…" : "ادفع واشترك"}</button>
      <p className="muted small center">بالاشتراك توافق على <Link href="/legal/terms">الشروط</Link> و<Link href="/legal/refund">سياسة الاسترداد</Link>.</p>
    </div>
  );
}
