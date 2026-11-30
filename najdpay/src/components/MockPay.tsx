"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function MockPay({ paymentId, status }: { paymentId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [failed, setFailed] = useState(status === "failed");

  async function go(result: "paid" | "failed") {
    setBusy(true);
    setErr("");
    const r = await call<{ status?: string }>(`/api/pay/mock/${paymentId}`, "POST", { result });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الدفع.");
    if (r.status === "paid") router.push("/me?new=1");
    else setFailed(true);
  }

  if (status === "paid") return <a className="btn btn-block" href="/me">الدفع تم، افتح اشتراكي</a>;
  if (failed) return <p className="err">الدفع ما تم. ارجع لصفحة المقهى وجرّب مرة ثانية.</p>;
  return (
    <div className="stack">
      <button className="btn btn-block" disabled={busy} onClick={() => go("paid")}>ادفع بمدى</button>
      <button className="btn btn-block btn-dark" disabled={busy} onClick={() => go("paid")}>Apple Pay</button>
      <button className="btn btn-ghost btn-block" disabled={busy} onClick={() => go("failed")}>جرّب دفع مرفوض</button>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
