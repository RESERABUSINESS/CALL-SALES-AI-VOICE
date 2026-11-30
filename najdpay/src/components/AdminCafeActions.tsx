"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

// اعتماد المقهى، ربط مفتاح الدفع الخاص فيه، أو إيقافه
export default function AdminCafeActions({ id, status, keyMask }: { id: string; status: string; keyMask: string }) {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [editKey, setEditKey] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function act(action: "approve" | "suspend" | "set_key") {
    setErr(""); setBusy(true);
    const r = await call(`/api/admin/cafes/${id}`, "PATCH", { action, paymentKey: key });
    setBusy(false);
    setConfirm(false);
    if (!r.ok) return setErr(r.error ?? "تعذر التنفيذ.");
    setKey(""); setEditKey(false);
    router.refresh();
  }

  const keyInput = (
    <input
      aria-label="مفتاح ستريم باي للمقهى"
      type="password"
      dir="ltr"
      autoComplete="off"
      placeholder="مفتاح ستريم باي (API key)"
      value={key}
      onChange={(e) => setKey(e.target.value)}
    />
  );

  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="admin-actions">
        {status !== "approved" && (
          <>
            {keyInput}
            <button className="btn btn-sm" disabled={busy} onClick={() => act("approve")}>{status === "suspended" ? "أعد التفعيل" : "اعتماد"}</button>
          </>
        )}
        {status === "approved" && editKey && (
          <>
            {keyInput}
            <button className="btn btn-sm" disabled={busy || !key} onClick={() => act("set_key")}>احفظ المفتاح</button>
            <button className="btn btn-sm btn-ghost" onClick={() => { setEditKey(false); setKey(""); }}>إلغاء</button>
          </>
        )}
        {status === "approved" && !editKey && !confirm && (
          <>
            <button className="btn btn-sm btn-ghost" onClick={() => setEditKey(true)}>{keyMask ? "غيّر مفتاح ستريم باي" : "اربط مفتاح ستريم باي"}</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(true)}>إيقاف</button>
          </>
        )}
        {status === "approved" && confirm && (
          <>
            <span className="small">تأكيد إيقاف المقهى؟</span>
            <button className="btn btn-sm" style={{ background: "var(--bad)", color: "#fff" }} disabled={busy} onClick={() => act("suspend")}>إيقاف</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>إلغاء</button>
          </>
        )}
      </div>
      {err && <p className="err small">{err}</p>}
    </div>
  );
}
