"use client";
// إدارة شركة: الموظفين، الإعدادات والمشروبات، ودفعة الشهر.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "./post";

type Company = { id: string; name: string; contactName: string; contactPhone: string; dailyLimit: number; cupPrice: number; status: string; itemIds: string[] };
type Emp = { id: string; name: string; phone: string; active: boolean; month: number };
type Props = {
  company: Company;
  menu: { id: string; name: string }[];
  employees: Emp[];
  paidThisMonth: boolean;
  workDays: number;
  history: { period: string; amount: string; employees: number }[];
};

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
const nf1 = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 1 });

export default function CompanyManager({ company, menu, employees, paidThisMonth, workDays, history }: Props) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const show = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2600); };

  // الموظفين
  const [ne, setNe] = useState({ name: "", phone: "" });
  const [neErr, setNeErr] = useState("");
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  // الإعدادات
  const [f, setF] = useState({ name: company.name, contactName: company.contactName, contactPhone: company.contactPhone, dailyLimit: String(company.dailyLimit), cupPrice: String(company.cupPrice), itemIds: company.itemIds });
  const [fErr, setFErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmPause, setConfirmPause] = useState(false);

  const activeCount = employees.filter((e) => e.active).length;
  const estimate = activeCount * workDays * company.dailyLimit * company.cupPrice;

  async function addEmployee() {
    setNeErr("");
    const r = await call(`/api/staff/companies/${company.id}/employees`, "POST", ne);
    if (!r.ok) return setNeErr(r.error ?? "تعذر الإضافة.");
    setNe({ name: "", phone: "" });
    show("انضاف الموظف. يدخل تطبيق نجد باي برقم جواله ويلقى قهوة الشركة");
    router.refresh();
  }

  async function toggle(e: Emp) {
    const r = await call(`/api/staff/companies/${company.id}/employees/${e.id}`, "PATCH", { active: !e.active });
    show(r.ok ? (e.active ? `أوقفت ${e.name}` : `فعّلت ${e.name}`) : r.error ?? "تعذر التنفيذ.");
    router.refresh();
  }

  async function remove(e: Emp) {
    if (confirmDel !== e.id) return setConfirmDel(e.id);
    setConfirmDel(null);
    const r = await call(`/api/staff/companies/${company.id}/employees/${e.id}`, "DELETE");
    show(r.ok ? `انحذف ${e.name}` : r.error ?? "تعذر الحذف.");
    router.refresh();
  }

  async function saveSettings() {
    setFErr(""); setBusy(true);
    const r = await call(`/api/staff/companies/${company.id}`, "PATCH", { ...f, dailyLimit: +f.dailyLimit, cupPrice: +f.cupPrice });
    setBusy(false);
    if (!r.ok) return setFErr(r.error ?? "تعذر الحفظ.");
    show("انحفظت إعدادات الشركة");
    router.refresh();
  }

  async function setStatus(status: "active" | "paused") {
    setConfirmPause(false);
    const r = await call(`/api/staff/companies/${company.id}`, "PATCH", { status });
    show(r.ok ? (status === "paused" ? "انوقف حساب الشركة" : "رجع حساب الشركة يشتغل") : r.error ?? "تعذر التنفيذ.");
    router.refresh();
  }

  async function markPaid() {
    const r = await call(`/api/staff/companies/${company.id}/invoices`, "POST");
    show(r.ok ? "سجلت استلام دفعة الشهر" : r.error ?? "تعذر التسجيل.");
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="pe-head">
        <div>
          <h1 style={{ fontSize: "1.3rem" }}>{company.name}</h1>
          <p className="muted small">{company.contactName || "بدون مسؤول"}{company.contactPhone ? <> · <span dir="ltr">{company.contactPhone}</span></> : null}</p>
        </div>
        {company.status === "paused" ? (
          <button className="btn" onClick={() => setStatus("active")}>أعد تفعيل الشركة</button>
        ) : confirmPause ? (
          <div className="row">
            <span className="small">الموظفين ما يقدرون يصرفون لين تفعّلها. متأكد؟</span>
            <button className="btn btn-sm" style={{ background: "var(--bad)", color: "#fff" }} onClick={() => setStatus("paused")}>أوقف</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirmPause(false)}>إلغاء</button>
          </div>
        ) : (
          <button className="btn btn-ghost" onClick={() => setConfirmPause(true)}>أوقف حساب الشركة</button>
        )}
      </div>

      {company.status === "paused" && <div className="status-note bad"><b>حساب الشركة موقوف</b><span>الموظفين ما يقدرون يصرفون قهوتهم لين تعيد التفعيل.</span></div>}

      <section className="card stack">
        <div className="pe-head">
          <h2 style={{ fontSize: "1.05rem" }}>دفعة الشهر</h2>
          {paidThisMonth ? <span className="pill ok">مستلمة</span> : <span className="pill low">بانتظار الدفع</span>}
        </div>
        <p className="small">
          {nf.format(activeCount)} موظف × {nf.format(workDays)} يوم × {nf.format(company.dailyLimit)} كوب × {nf1.format(company.cupPrice)} ريال = <b className="num">{nf1.format(estimate)} ريال</b>
        </p>
        <p className="muted small">الشركة تحوّل المبلغ لحسابك مباشرة، وأنت تسجّل الاستلام هنا عشان يبقى عندك سجل.</p>
        {!paidThisMonth && <button className="btn" style={{ alignSelf: "flex-start" }} onClick={markPaid}>سجّل استلام دفعة هذا الشهر</button>}
        {history.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>الشهر</th><th>المبلغ</th><th>الموظفين</th></tr></thead>
              <tbody>{history.map((h) => <tr key={h.period}><td dir="ltr" style={{ textAlign: "right" }}>{h.period}</td><td>{h.amount}</td><td className="num">{nf.format(h.employees)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card stack">
        <h2 style={{ fontSize: "1.05rem" }}>الموظفين <span className="muted small">({nf.format(employees.length)})</span></h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>الاسم</th><th>الجوال</th><th>أكواب هذا الشهر</th><th>الحالة</th><th></th></tr></thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td dir="ltr" style={{ textAlign: "right" }}>{e.phone}</td>
                  <td className="num">{nf.format(e.month)}</td>
                  <td><span className={`pill ${e.active ? "ok" : "off"}`}>{e.active ? "فعّال" : "موقوف"}</span></td>
                  <td>
                    <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                      <button className="icon-btn" onClick={() => toggle(e)}>{e.active ? "أوقف" : "فعّل"}</button>
                      <button className={`icon-btn${confirmDel === e.id ? " danger" : ""}`} onClick={() => remove(e)}>{confirmDel === e.id ? "تأكيد الحذف" : "احذف"}</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!employees.length && <tr><td colSpan={5} className="muted">أضف أول موظف تحت.</td></tr>}
            </tbody>
          </table>
        </div>
        <form className="grid4" onSubmit={(ev) => { ev.preventDefault(); addEmployee(); }}>
          <div className="field"><label htmlFor="ne-name">اسم الموظف</label><input id="ne-name" value={ne.name} onChange={(ev) => setNe({ ...ne, name: ev.target.value })} /></div>
          <div className="field"><label htmlFor="ne-phone">جواله</label><input id="ne-phone" type="tel" dir="ltr" placeholder="05xxxxxxxx" value={ne.phone} onChange={(ev) => setNe({ ...ne, phone: ev.target.value })} /></div>
          <button className="btn">أضف الموظف</button>
        </form>
        {neErr && <p className="err">{neErr}</p>}
        <p className="muted small">الموظف يفتح تطبيق نجد باي، ويدخل برقم جواله، ويلقى بطاقة قهوة الشركة جاهزة.</p>
      </section>

      <section className="card stack">
        <h2 style={{ fontSize: "1.05rem" }}>إعدادات الشركة</h2>
        <div className="pe-grid">
          <div className="field"><label htmlFor="cs-name">اسم الشركة</label><input id="cs-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="cs-cn">اسم المسؤول</label><input id="cs-cn" value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></div>
          <div className="field"><label htmlFor="cs-cp">جوال المسؤول</label><input id="cs-cp" type="tel" dir="ltr" value={f.contactPhone} onChange={(e) => setF({ ...f, contactPhone: e.target.value })} /></div>
        </div>
        <div className="pe-grid">
          <div className="field"><label htmlFor="cs-limit">الحد اليومي لكل موظف</label><div className="unit"><input id="cs-limit" type="number" min={1} max={5} value={f.dailyLimit} onChange={(e) => setF({ ...f, dailyLimit: e.target.value })} /><span>كوب</span></div></div>
          <div className="field"><label htmlFor="cs-price">سعر الكوب على الشركة</label><div className="unit"><input id="cs-price" type="number" step="0.5" value={f.cupPrice} onChange={(e) => setF({ ...f, cupPrice: e.target.value })} /><span>ريال</span></div></div>
        </div>
        <div className="drink-pick">
          {menu.map((m) => (
            <label key={m.id}>
              <span>{m.name}</span>
              <input type="checkbox" checked={f.itemIds.includes(m.id)} onChange={(e) => setF({ ...f, itemIds: e.target.checked ? [...f.itemIds, m.id] : f.itemIds.filter((x) => x !== m.id) })} />
            </label>
          ))}
        </div>
        {fErr && <p className="err">{fErr}</p>}
        <button className="btn" style={{ alignSelf: "flex-start" }} disabled={busy} onClick={saveSettings}>{busy ? "جاري الحفظ…" : "احفظ الإعدادات"}</button>
      </section>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
