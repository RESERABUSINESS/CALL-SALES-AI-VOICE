"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function AdminLogin() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="auth-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(""); setBusy(true);
        const r = await call("/api/admin/login", "POST", { password: pw });
        setBusy(false);
        if (!r.ok) return setErr(r.error ?? "تعذر الدخول.");
        router.push("/admin");
        router.refresh();
      }}
    >
      <div><h1>لوحة المشرف</h1><p className="muted small">اعتماد المقاهي الجديدة وإيقافها.</p></div>
      <div className="field"><label htmlFor="ad-pw">كلمة المرور</label><input id="ad-pw" type="password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-block" disabled={busy || !pw}>دخول</button>
    </form>
  );
}
