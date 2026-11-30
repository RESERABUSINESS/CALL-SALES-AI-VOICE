"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function StaffLogin({ demo }: { demo: boolean }) {
  const router = useRouter();
  const [slug, setSlug] = useState("almarkaz");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function demoLogin(role: "owner" | "barista") {
    setErr(""); setBusy(true);
    const r = await call("/api/staff/demo-login", "POST", { role });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الدخول.");
    router.push("/cafe");
    router.refresh();
  }

  return (
    <div className="stack">
      {demo && (
        <div className="card stack">
          <h2 style={{ fontSize: "1.1rem" }}>دخول تجريبي</h2>
          <p className="muted small">ادخل المقهى التجريبي مباشرة، بدون رقم سري.</p>
          <div className="row">
            <button className="btn" style={{ flex: 1 }} disabled={busy} onClick={() => demoLogin("owner")}>كصاحب المقهى</button>
            <button className="btn btn-ghost" style={{ flex: 1 }} disabled={busy} onClick={() => demoLogin("barista")}>كباريستا</button>
          </div>
        </div>
      )}
      <form
        className="card stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr("");
          if (!slug.trim() || !phone.trim() || !pin.trim()) return setErr("عبّ رمز المقهى ورقم الجوال والرقم السري.");
          setBusy(true);
          const r = await call("/api/staff/login", "POST", { slug, phone, pin });
          setBusy(false);
          if (!r.ok) return setErr(r.error ?? "تعذر الدخول.");
          router.push("/cafe");
          router.refresh();
        }}
      >
        <h1 style={{ fontSize: "1.1rem" }}>دخول طاقم المقهى</h1>
        <div className="field"><label htmlFor="st-slug">رمز المقهى</label><input id="st-slug" dir="ltr" value={slug} onChange={(e) => setSlug(e.target.value)} autoCapitalize="none" /></div>
        <div className="field"><label htmlFor="st-phone">رقم جوال الموظف</label><input id="st-phone" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <div className="field"><label htmlFor="st-pin">الرقم السري</label><input id="st-pin" type="password" dir="ltr" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-block" disabled={busy}>دخول</button>
      </form>
    </div>
  );
}
