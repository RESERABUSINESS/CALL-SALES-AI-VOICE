"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 1 });

export default function NewCompany({ menu }: { menu: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", contactName: "", contactPhone: "", dailyLimit: "1", cupPrice: "11" });
  const [items, setItems] = useState<string[]>(menu.slice(0, 2).map((m) => m.id));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return <button className="btn" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(true)}>أضف شركة</button>;

  const estimate = 20 * 22 * (+f.dailyLimit || 0) * (+f.cupPrice || 0);

  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(""); setBusy(true);
        const r = await call<{ id?: string }>("/api/staff/companies", "POST", { ...f, dailyLimit: +f.dailyLimit, cupPrice: +f.cupPrice, itemIds: items });
        setBusy(false);
        if (!r.ok || !r.id) return setErr(r.error ?? "تعذر الإضافة.");
        router.push(`/cafe/companies/${r.id}`);
      }}
    >
      <h2 style={{ fontSize: "1.1rem" }}>شركة جديدة</h2>
      <div className="pe-grid">
        <div className="field"><label htmlFor="nc-name">اسم الشركة</label><input id="nc-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="مثل: شركة الأفق" /></div>
        <div className="field"><label htmlFor="nc-cn">اسم المسؤول</label><input id="nc-cn" value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></div>
        <div className="field"><label htmlFor="nc-cp">جوال المسؤول</label><input id="nc-cp" type="tel" dir="ltr" value={f.contactPhone} onChange={(e) => setF({ ...f, contactPhone: e.target.value })} placeholder="05xxxxxxxx" /></div>
      </div>
      <div className="pe-grid">
        <div className="field"><label htmlFor="nc-limit">الحد اليومي لكل موظف</label><div className="unit"><input id="nc-limit" type="number" min={1} max={5} value={f.dailyLimit} onChange={(e) => setF({ ...f, dailyLimit: e.target.value })} /><span>كوب</span></div></div>
        <div className="field"><label htmlFor="nc-price">سعر الكوب على الشركة</label><div className="unit"><input id="nc-price" type="number" step="0.5" value={f.cupPrice} onChange={(e) => setF({ ...f, cupPrice: e.target.value })} /><span>ريال</span></div></div>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="pe-sec">
        <legend style={{ fontWeight: 700, fontSize: ".95rem", marginBottom: 8 }}>المشروبات المسموحة للموظفين</legend>
        <div className="drink-pick">
          {menu.map((m) => (
            <label key={m.id}>
              <span>{m.name}</span>
              <input type="checkbox" checked={items.includes(m.id)} onChange={(e) => setItems(e.target.checked ? [...items, m.id] : items.filter((x) => x !== m.id))} />
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">مثال: شركة فيها 20 موظف، فاتورتها تقريبًا <b className="num">{nf.format(estimate)} ريال</b> بالشهر (22 يوم دوام).</p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? "جاري الإضافة…" : "أضف الشركة"}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>إلغاء</button>
      </div>
    </form>
  );
}
