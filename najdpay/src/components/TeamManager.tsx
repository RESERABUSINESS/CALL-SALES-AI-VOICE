"use client";
// موظفين المقهى: إضافة باريستا، تغيير رقمه السري، إيقافه أو إرجاعه.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

type Member = { id: string; name: string; phone: string; role: string; active: boolean };

export default function TeamManager({ members }: { members: Member[] }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", phone: "", pin: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [pinFor, setPinFor] = useState<string | null>(null);
  const [newPin, setNewPin] = useState("");

  async function add() {
    setErr(""); setOk(""); setBusy(true);
    const r = await call("/api/staff/team", "POST", f);
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الإضافة.");
    setOk(`انضاف ${f.name}. يدخل من صفحة دخول المقهى برقم جواله والرقم السري.`);
    setF({ name: "", phone: "", pin: "" });
    router.refresh();
  }
  async function patch(id: string, data: Record<string, unknown>, done: string) {
    setErr(""); setOk(""); setBusy(true);
    const r = await call(`/api/staff/team/${id}`, "PATCH", data);
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر التعديل.");
    setOk(done); setPinFor(null); setNewPin("");
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="set-card">
        <div className="set-head"><div><h2>أضف باريستا</h2><p>الباريستا يقدر يمسح ويشوف المشتركين بس. ما يشوف الدخل ولا الإعدادات.</p></div></div>
        <form className="team-form" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <div className="field"><label htmlFor="tm-n">الاسم</label><input id="tm-n" value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="tm-p">رقم الجوال</label><input id="tm-p" type="tel" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div className="field"><label htmlFor="tm-k">رقم سري للدخول (4 إلى 8 أرقام)</label><input id="tm-k" type="password" dir="ltr" inputMode="numeric" autoComplete="new-password" placeholder="1234" value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value })} /></div>
          <button className="btn" disabled={busy || !f.name.trim() || !f.phone.trim() || f.pin.length < 4}>أضف</button>
        </form>
        {err && <p className="err" role="alert">{err}</p>}
        {ok && <p className="ok-text small" role="status">{ok}</p>}
      </section>

      <section className="set-card">
        <div className="set-head"><div><h2>الفريق</h2></div></div>
        <ul className="team-list">
          {members.map((m) => (
            <li key={m.id} className={m.active ? "" : "off"}>
              <div className="team-av" aria-hidden="true">{m.name.slice(0, 1)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{m.name}</b> <span className={`pill ${m.role === "owner" ? "ok" : m.active ? "low" : "off"}`}>{m.role === "owner" ? "صاحب المقهى" : m.active ? "باريستا" : "موقوف"}</span>
                <p className="muted small" dir="ltr" style={{ textAlign: "right" }}>{m.phone}</p>
              </div>
              {m.role !== "owner" && (
                pinFor === m.id ? (
                  <form className="row" onSubmit={(e) => { e.preventDefault(); patch(m.id, { pin: newPin }, `تغيّر الرقم السري لـ${m.name}.`); }}>
                    <input className="mini-in" style={{ width: 120 }} type="password" dir="ltr" inputMode="numeric" aria-label="الرقم السري الجديد" placeholder="رقم جديد" value={newPin} onChange={(e) => setNewPin(e.target.value)} autoFocus />
                    <button className="btn btn-sm" disabled={busy || newPin.length < 4}>احفظ</button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setPinFor(null); setNewPin(""); }}>إلغاء</button>
                  </form>
                ) : (
                  <div className="row">
                    {m.active && <button className="btn btn-sm btn-ghost" onClick={() => setPinFor(m.id)}>رقم سري جديد</button>}
                    <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => patch(m.id, { active: !m.active }, m.active ? `توقف حساب ${m.name}.` : `رجع حساب ${m.name}.`)}>{m.active ? "إيقاف" : "إرجاع"}</button>
                  </div>
                )
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
