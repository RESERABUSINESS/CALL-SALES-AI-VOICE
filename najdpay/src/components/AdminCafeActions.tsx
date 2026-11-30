"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function AdminCafeActions({ id, status, paymentAccount }: { id: string; status: string; paymentAccount: string }) {
  const router = useRouter();
  const [account, setAccount] = useState(paymentAccount);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function act(action: "approve" | "suspend") {
    setErr(""); setBusy(true);
    const r = await call(`/api/admin/cafes/${id}`, "PATCH", { action, paymentAccount: account });
    setBusy(false);
    setConfirm(false);
    if (!r.ok) return setErr(r.error ?? "تعذر التنفيذ.");
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="admin-actions">
        {status !== "approved" && (
          <>
            <input aria-label="رقم حساب الدفع" dir="ltr" placeholder="رقم حساب الدفع (اختياري)" value={account} onChange={(e) => setAccount(e.target.value)} />
            <button className="btn btn-sm" disabled={busy} onClick={() => act("approve")}>{status === "suspended" ? "أعد التفعيل" : "اعتماد"}</button>
          </>
        )}
        {status === "approved" &&
          (confirm ? (
            <>
              <span className="small">تأكيد إيقاف المقهى؟</span>
              <button className="btn btn-sm" style={{ background: "var(--bad)", color: "#fff" }} disabled={busy} onClick={() => act("suspend")}>إيقاف</button>
              <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>إلغاء</button>
            </>
          ) : (
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(true)}>إيقاف</button>
          ))}
      </div>
      {err && <p className="err small">{err}</p>}
    </div>
  );
}
