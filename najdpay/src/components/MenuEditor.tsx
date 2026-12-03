"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";
import PackageView from "./PackageView";

type MenuItem = { id: string; name: string; price: number; surcharge: number; custom: boolean };
type Pkg = { id: string; title: string; cups: number; price: number; normal: number; active: boolean; itemIds: string[] };

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 1 });

function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  return {
    msg,
    show: (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 2600); },
  };
}

export default function MenuEditor({ menu, packages }: { menu: MenuItem[]; packages: Pkg[] }) {
  const router = useRouter();
  const toast = useToast();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [nd, setNd] = useState({ name: "", price: "20", surcharge: "0" });
  const [ndErr, setNdErr] = useState("");
  const [np, setNp] = useState({ title: "", cups: "20", price: "200", normal: "15" });
  const [npErr, setNpErr] = useState("");

  async function patchItem(id: string, data: Record<string, number>) {
    const r = await call(`/api/staff/menu/${id}`, "PATCH", data);
    if (!r.ok) return toast.show(r.error ?? "تعذر الحفظ.");
    toast.show("انحفظ");
    router.refresh();
  }

  async function delItem(id: string) {
    if (confirmDel !== id) return setConfirmDel(id);
    setConfirmDel(null);
    const r = await call(`/api/staff/menu/${id}`, "DELETE");
    toast.show(r.ok ? "انحذف المشروب من القائمة والباقات" : r.error ?? "تعذر الحذف.");
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="card stack">
        <h2 style={{ fontSize: "1.05rem" }}>قائمة مشروباتك</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>المشروب</th><th>سعره (ريال)</th><th>فرق يدفعه المشترك</th><th></th></tr></thead>
            <tbody>
              {menu.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}{m.custom && <span className="tag">خاص بالمقهى</span>}</td>
                  <td><input className="mini-in" type="number" min={1} max={200} step="0.5" defaultValue={m.price} aria-label={`سعر ${m.name}`} onBlur={(e) => +e.target.value !== m.price && patchItem(m.id, { price: +e.target.value })} /></td>
                  <td><input className="mini-in" type="number" min={0} max={100} step="0.5" defaultValue={m.surcharge} aria-label={`فرق ${m.name}`} onBlur={(e) => +e.target.value !== m.surcharge && patchItem(m.id, { surcharge: +e.target.value })} /></td>
                  <td><button className={`icon-btn${confirmDel === m.id ? " danger" : ""}`} onClick={() => delItem(m.id)}>{confirmDel === m.id ? "تأكيد الحذف" : "احذف"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form
          className="grid4"
          onSubmit={async (e) => {
            e.preventDefault();
            setNdErr("");
            const r = await call("/api/staff/menu", "POST", { name: nd.name, price: +nd.price, surcharge: +nd.surcharge });
            if (!r.ok) return setNdErr(r.error ?? "تعذر الإضافة.");
            setNd({ name: "", price: "20", surcharge: "0" });
            toast.show("انضاف المشروب. اختر تحت أي باقة يدخل فيها");
            router.refresh();
          }}
        >
          <div className="field"><label htmlFor="nd-name">اسم المشروب</label><input id="nd-name" value={nd.name} placeholder="مثل: لاتيه الزعفران" onChange={(e) => setNd({ ...nd, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="nd-price">سعره (ريال)</label><input id="nd-price" type="number" step="0.5" value={nd.price} onChange={(e) => setNd({ ...nd, price: e.target.value })} /></div>
          <div className="field"><label htmlFor="nd-sur">فرق للمشترك</label><input id="nd-sur" type="number" step="0.5" value={nd.surcharge} onChange={(e) => setNd({ ...nd, surcharge: e.target.value })} /></div>
          <button className="btn">أضف المشروب</button>
        </form>
        {ndErr && <p className="err">{ndErr}</p>}
        <p className="muted small">الفرق يعني المشروب مشمول، بس المشترك يدفع مبلغ صغير زيادة عند الكاشير. خلّه صفر لو مشمول بالكامل.</p>
      </section>

      <section className="stack">
        <h2 style={{ fontSize: "1.05rem" }}>الباقات</h2>
        {packages.map((p) => <PackageCard key={p.id} pkg={p} menu={menu} onDone={(m) => { toast.show(m); router.refresh(); }} />)}
        <form
          className="card stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setNpErr("");
            const r = await call("/api/staff/packages", "POST", { title: np.title, cups: +np.cups, price: +np.price, normal: +np.normal });
            if (!r.ok) return setNpErr(r.error ?? "تعذر الإنشاء.");
            setNp({ title: "", cups: "20", price: "200", normal: "15" });
            toast.show("انضافت الباقة متوقفة. اختر مشروباتها وفعّلها");
            router.refresh();
          }}
        >
          <h3 style={{ fontSize: "1rem" }}>باقة جديدة</h3>
          <div className="grid4">
            <div className="field"><label htmlFor="np-title">اسم الباقة</label><input id="np-title" value={np.title} placeholder="مثل: المختصة" onChange={(e) => setNp({ ...np, title: e.target.value })} /></div>
            <div className="field"><label htmlFor="np-cups">عدد الأكواب</label><input id="np-cups" type="number" value={np.cups} onChange={(e) => setNp({ ...np, cups: e.target.value })} /></div>
            <div className="field"><label htmlFor="np-price">سعر الباقة</label><input id="np-price" type="number" step="0.5" value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} /></div>
            <div className="field"><label htmlFor="np-normal">سعر الكوب العادي</label><input id="np-normal" type="number" step="0.5" value={np.normal} onChange={(e) => setNp({ ...np, normal: e.target.value })} /></div>
          </div>
          {npErr && <p className="err">{npErr}</p>}
          <button className="btn" style={{ alignSelf: "flex-start" }}>أضف الباقة</button>
        </form>
      </section>
      {toast.msg && <div className="toast" role="status">{toast.msg}</div>}
    </div>
  );
}

function PackageCard({ pkg, menu, onDone }: { pkg: Pkg; menu: MenuItem[]; onDone: (msg: string) => void }) {
  const initial = { title: pkg.title, cups: String(pkg.cups), price: String(pkg.price), normal: String(pkg.normal), active: pkg.active, itemIds: pkg.itemIds };
  const [f, setF] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);
  const chosen = menu.filter((m) => f.itemIds.includes(m.id));
  const toH = (v: string) => Math.round((+v || 0) * 100);

  async function save() {
    setErr("");
    if (f.active && !f.itemIds.length) return setErr("اختر مشروب واحد على الأقل قبل ما تفعّل الباقة.");
    setBusy(true);
    const r = await call(`/api/staff/packages/${pkg.id}`, "PATCH", { title: f.title, cups: +f.cups, price: +f.price, normal: +f.normal, active: f.active, itemIds: f.itemIds });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "تعذر الحفظ.");
    setSaved(f);
    onDone("انحفظت الباقة، والعميل يشوفها الحين بهذا الشكل");
  }

  return (
    <section className="card pe">
      <div className="pe-form">
        <div className="pe-head">
          <h3 style={{ fontSize: "1.1rem" }}>باقة {f.title || "بدون اسم"}</h3>
          <label className="switch-row">
            <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
            {f.active ? "ظاهرة للعملاء" : "مخفية عن العملاء"}
          </label>
        </div>

        <div className="pe-sec">
          <h4>1. الاسم والسعر</h4>
          <div className="field"><label htmlFor={`t-${pkg.id}`}>اسم الباقة</label><input id={`t-${pkg.id}`} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="مثل: الكلاسيك" /></div>
          <div className="pe-grid">
            <div className="field"><label htmlFor={`c-${pkg.id}`}>عدد الأكواب</label><div className="unit"><input id={`c-${pkg.id}`} type="number" inputMode="numeric" value={f.cups} onChange={(e) => setF({ ...f, cups: e.target.value })} /><span>كوب</span></div></div>
            <div className="field"><label htmlFor={`p-${pkg.id}`}>سعر الباقة بالشهر</label><div className="unit"><input id={`p-${pkg.id}`} type="number" step="0.5" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /><span>ريال</span></div></div>
            <div className="field"><label htmlFor={`n-${pkg.id}`}>سعر الكوب بدون اشتراك</label><div className="unit"><input id={`n-${pkg.id}`} type="number" step="0.5" inputMode="decimal" value={f.normal} onChange={(e) => setF({ ...f, normal: e.target.value })} /><span>ريال</span></div></div>
          </div>
          <p>سعر الكوب بدون اشتراك نستخدمه بس عشان نوضح للعميل كم يوفّر.</p>
        </div>

        <div className="pe-sec">
          <h4>2. المشروبات المشمولة <span className="muted small">({nf.format(chosen.length)} مختارة)</span></h4>
          <p>العميل يختار واحد منها مع كل كوب. المشروب اللي عليه فرق يدفع العميل الفرق عند الكاشير.</p>
          <div className="drink-pick">
            {menu.map((m) => (
              <label key={m.id}>
                <span>
                  {m.name}
                  {m.surcharge > 0 && <small> +{nf.format(m.surcharge)}</small>}
                </span>
                <input
                  type="checkbox"
                  checked={f.itemIds.includes(m.id)}
                  onChange={(e) => setF({ ...f, itemIds: e.target.checked ? [...f.itemIds, m.id] : f.itemIds.filter((x) => x !== m.id) })}
                />
              </label>
            ))}
          </div>
        </div>

        {err && <p className="err" role="alert">{err}</p>}
        <div className="pe-bar">
          <button className="btn" disabled={busy || !dirty} onClick={save}>{busy ? "جاري الحفظ…" : "احفظ الباقة"}</button>
          {dirty ? <span className="dirty">فيه تعديلات ما انحفظت</span> : <span className="muted small">كل شي محفوظ</span>}
          {dirty && <button className="link-btn" onClick={() => { setF(saved); setErr(""); }}>تراجع</button>}
        </div>
      </div>

      <div className="pe-preview">
        <p>كذا يشوفها العميل</p>
        <PackageView
          title={f.title || "بدون اسم"}
          cups={Math.max(0, Math.round(+f.cups || 0))}
          priceHalalas={toH(f.price)}
          normalCupHalalas={toH(f.normal)}
          items={chosen.map((m) => ({ name: m.name, surchargeHalalas: Math.round(m.surcharge * 100) }))}
          action={<button className="btn btn-block" disabled>{f.active ? "اشترك في هذي الباقة" : "الباقة مخفية"}</button>}
        />
      </div>
    </section>
  );
}
