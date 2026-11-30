"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

export default function StaffLogin() {
  const router = useRouter();
  const [slug, setSlug] = useState("almarkaz");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(""); setBusy(true);
        const r = await call("/api/staff/login", "POST", { slug, phone, pin });
        setBusy(false);
        if (!r.ok) return setErr(r.error ?? "تعذر الدخول.");
        router.push("/cafe");
        router.refresh();
      }}
    >
      <h1 style={{ fontSize: "1.2rem" }}>دخول طاقم المقهى</h1>
      <div className="field"><label htmlFor="st-slug">رمز المقهى</label><input id="st-slug" dir="ltr" value={slug} onChange={(e) => setSlug(e.target.value)} /></div>
      <div className="field"><label htmlFor="st-phone">رقم الجوال</label><input id="st-phone" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      <div className="field"><label htmlFor="st-pin">الرقم السري</label><input id="st-pin" type="password" dir="ltr" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-block" disabled={busy}>دخول</button>
    </form>
  );
}
