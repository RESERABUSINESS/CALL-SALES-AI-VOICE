"use client";
// إعدادات المقهى لصاحبه: ربط بوابة الدفع بنفسه، وموقع المقهى.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

type Gateway = { id: "streampay" | "moyasar"; name: string; keyLabel: string; keyHint: string; where: string };

export function PaymentConnect({ gateways, current, mask, status }: { gateways: Gateway[]; current: string | null; mask: string; status: string }) {
  const router = useRouter();
  const [provider, setProvider] = useState<Gateway["id"]>((current as Gateway["id"]) ?? "streampay");
  const [key, setKey] = useState("");
  const [edit, setEdit] = useState(!current);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const g = gateways.find((x) => x.id === provider)!;

  async function connect() {
    setBusy(true); setMsg(null);
    const r = await call<{ status?: string }>("/api/staff/payment", "POST", { provider, key });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "تعذر الربط." });
    setKey(""); setEdit(false);
    setMsg({ ok: true, text: status === "pending" ? "انربطت البوابة وتفعّلت صفحتك للعملاء ✓" : "انربطت البوابة ✓" });
    router.refresh();
  }

  if (current && !edit) {
    return (
      <div className="stack" style={{ gap: 10 }}>
        <div className="connected">
          <span className="ready-dot ok-dot" aria-hidden="true">✓</span>
          <div>
            <b>مربوط بـ{gateways.find((x) => x.id === current)?.name ?? current}</b>
            <span className="muted small" dir="ltr">{mask}</span>
          </div>
          <button className="btn btn-sm btn-ghost" onClick={() => { setEdit(true); setMsg(null); }}>غيّر</button>
        </div>
        {msg && <p className={msg.ok ? "ok-text small" : "err"} role="status">{msg.text}</p>}
        <p className="set-note">الفلوس تنزل في حسابك عند البوابة مباشرة. نجد باي ما يمسك أي مبلغ.</p>
      </div>
    );
  }

  return (
    <form className="stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); connect(); }}>
      <div className="field">
        <span className="lbl">بوابة الدفع اللي تتعامل معها</span>
        <div className="gw-pick" role="radiogroup" aria-label="بوابة الدفع">
          {gateways.map((x) => (
            <label key={x.id} className={provider === x.id ? "on" : ""}>
              <input type="radio" name="gw" value={x.id} checked={provider === x.id} onChange={() => { setProvider(x.id); setMsg(null); }} />
              <b>{x.name}</b>
            </label>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="gw-key">{g.keyLabel}</label>
        <input id="gw-key" type="password" dir="ltr" autoComplete="off" spellCheck={false} placeholder="الصق المفتاح هنا" value={key} onChange={(e) => setKey(e.target.value)} />
        <span className="muted small">{g.keyHint}. ما عندك حساب؟ سجّل في <a href={g.where} target="_blank" rel="noopener noreferrer">{g.name}</a>.</span>
      </div>
      {msg && <p className={msg.ok ? "ok-text small" : "err"} role="alert">{msg.text}</p>}
      <div className="row">
        <button className="btn" disabled={busy || key.trim().length < 20}>{busy ? "نتأكد من المفتاح…" : "اربط وفعّل"}</button>
        {current && <button type="button" className="btn btn-ghost" onClick={() => { setEdit(false); setKey(""); setMsg(null); }}>إلغاء</button>}
      </div>
      <p className="set-note">نتأكد من المفتاح مع {g.name} مباشرة، وننحفظه مشفّر. أول ما ينربط تتفعّل صفحة المقهى للعملاء.</p>
    </form>
  );
}

export function LocationForm({ initial }: { initial: { district: string; mapsUrl: string; lat: number | null; lng: number | null } }) {
  const router = useRouter();
  const [district, setDistrict] = useState(initial.district);
  const [mapsUrl, setMapsUrl] = useState(initial.mapsUrl);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initial.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function locate() {
    setMsg(null);
    if (!navigator.geolocation) return setMsg({ ok: false, text: "جهازك ما يدعم تحديد الموقع. الصق رابط قوقل ماب بدالها." });
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setMsg({ ok: true, text: "حددنا موقعك. اضغط حفظ." }); },
      () => { setLocating(false); setMsg({ ok: false, text: "ما قدرنا نحدد الموقع. اسمح للمتصفح بالموقع، أو الصق رابط قوقل ماب." }); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function save() {
    setBusy(true); setMsg(null);
    const r = await call("/api/staff/cafe", "PATCH", { district, mapsUrl: mapsUrl.trim() || null, lat: coords?.lat ?? null, lng: coords?.lng ?? null });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "تعذر الحفظ." });
    setMsg({ ok: true, text: "انحفظ الموقع ✓" });
    router.refresh();
  }

  const preview = mapsUrl.trim() || (coords ? `https://www.google.com/maps?q=${coords.lat},${coords.lng}` : "");

  return (
    <form className="stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="field">
        <label htmlFor="loc-d">الحي والمدينة</label>
        <input id="loc-d" placeholder="مثال: العليا، الرياض" value={district} maxLength={60} onChange={(e) => setDistrict(e.target.value)} />
      </div>
      <div className="loc-choices">
        <button type="button" className="btn btn-ghost" onClick={locate} disabled={locating}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="8" /></svg>
          {locating ? "نحدد موقعك…" : "حدد موقعي تلقائي"}
        </button>
        <span className="muted small">أو</span>
        <div className="field" style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor="loc-u" className="sr-only">رابط قوقل ماب</label>
          <input id="loc-u" dir="ltr" inputMode="url" placeholder="الصق رابط قوقل ماب" value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} />
        </div>
      </div>
      {coords && !mapsUrl.trim() && <p className="muted small">الموقع المحدد: <span dir="ltr" className="num">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span></p>}
      {preview && <a className="small" href={preview} target="_blank" rel="noopener noreferrer">شوف الموقع على الخريطة ←</a>}
      {msg && <p className={msg.ok ? "ok-text small" : "err"} role="status">{msg.text}</p>}
      <div><button className="btn" disabled={busy}>{busy ? "جاري الحفظ…" : "احفظ الموقع"}</button></div>
      <p className="set-note">العملاء يشوفون زر «الموقع على الخريطة» في صفحة المقهى.</p>
    </form>
  );
}
