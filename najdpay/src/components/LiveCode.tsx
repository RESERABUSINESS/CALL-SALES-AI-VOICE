"use client";
// يجيب الرمز من الخادم ويجدده كل 30 ثانية. ويراقب عدد الأكواب عشان يبين "تم صرف كوب" لما الباريستا يمسح.
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

// نفس البطاقة للاشتراك الشخصي ولقهوة الشركة. للشركة: الرقم الكبير هو المتبقي اليوم.
type Props = {
  subscriptionId: string;
  cafeName: string;
  title: string;
  cups: number;
  initialLeft: number;
  disabled: boolean;
  kind?: "subscription" | "employee";
  disabledText?: string;
  // للبطاقة المعلّقة: اسم المشترك، ومن متى مشترك، وكم يوم باقي، وكم وفّر
  holder?: string;
  since?: string;
  daysLeft?: number | null;
  savedHalalas?: number | null;
};
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");

export default function LiveCode({ subscriptionId, cafeName, title, cups, initialLeft, disabled, kind = "subscription", disabledText, holder, since, daysLeft, savedHalalas }: Props) {
  const emp = kind === "employee";
  const [img, setImg] = useState<string | null>(null);
  const [left, setLeft] = useState(initialLeft);
  const [secs, setSecs] = useState(30);
  const [flash, setFlash] = useState(false);
  const [err, setErr] = useState("");
  const expiresAt = useRef(0);
  const leftRef = useRef(initialLeft);
  const lastPayload = useRef("");

  useEffect(() => {
    if (disabled) return;
    let stop = false;
    let poll: ReturnType<typeof setTimeout>;

    async function load() {
      try {
        const res = await fetch(emp ? `/api/me/company-code?emp=${subscriptionId}` : `/api/me/code?sub=${subscriptionId}`, { cache: "no-store" });
        const r = await res.json();
        if (!r.ok) { setErr(r.error ?? "تعذر تحميل الرمز."); return; }
        setErr("");
        expiresAt.current = r.expiresAtMs;
        if (r.payload !== lastPayload.current) {
          lastPayload.current = r.payload;
          setImg(await QRCode.toDataURL(r.payload, { margin: 1, width: 440, errorCorrectionLevel: "M" }));
        }
        if (r.cupsLeft < leftRef.current) { setFlash(true); setTimeout(() => setFlash(false), 2200); }
        leftRef.current = r.cupsLeft;
        setLeft(r.cupsLeft);
      } catch {
        setErr("تعذر الاتصال. الرمز يتجدد لما يرجع الإنترنت.");
      }
    }

    // نتحقق كل 4 ثواني عشان نعرف بسرعة لو انصرف كوب، والرمز ينجدد لما تنتهي نافذته
    async function loop() {
      if (stop) return;
      await load();
      poll = setTimeout(loop, 4000);
    }
    loop();
    const tick = setInterval(() => setSecs(Math.max(0, Math.ceil((expiresAt.current - Date.now()) / 1000))), 500);
    return () => { stop = true; clearTimeout(poll); clearInterval(tick); };
  }, [subscriptionId, disabled, emp]);

  const saved = savedHalalas != null && savedHalalas > 0 ? Math.round(savedHalalas / 100) : 0;

  return (
    <div className="lanyard">
      <div className="hang">
        <div className="strap" aria-hidden="true" />
        <div className="clip" aria-hidden="true" />
        <div className="badge">
          <div className="badge-in">
            {since && <span className="since" dir="ltr">since {since}</span>}
            <b className="holder">{holder || "مشترك"}</b>
            <span className="badge-sub">{cafeName} · {emp ? `قهوة ${title}` : `باقة ${title}`}</span>
            {disabled ? (
              <div className="qr-box off"><p className="qr-note">{disabledText ?? "الباقة خلصت أو انتهت. تقدر تشترك من جديد من صفحة المقهى."}</p></div>
            ) : (
              <div className="qr-box">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img ? <img src={img} alt="رمز الاشتراك" /> : <div className="qr-wait" />}
              </div>
            )}
            {!disabled && (
              <div className="badge-timer">
                <div className="timer"><i style={{ transform: `scaleX(${secs / 30})` }} /></div>
                <span>يتجدد خلال <b className="px">{secs}</b> ثانية</span>
              </div>
            )}
            {err && <span className="qr-note" style={{ color: "#b42318" }}>{err}</span>}
          </div>
          <div className="stk stk-cups" aria-label={`باقي ${left} كوب من ${cups}`}>
            <b className="px">{left}</b><span>{emp ? "باقي اليوم" : "كوب باقي"}</span>
          </div>
          {!emp && daysLeft != null && (
            <div className="stk stk-days"><b className="px">{daysLeft}</b><span>{daysLeft === 1 ? "يوم" : "أيام"}</span></div>
          )}
          {!emp && saved > 0 && <div className="stk stk-save">وفّرت <b className="px">{saved}</b> ريال</div>}
          {emp && <div className="stk stk-save">من <b className="px">{cups}</b> باليوم</div>}
          {flash && <div className="flash" role="status"><span>تم صرف كوب ✓</span><span style={{ fontSize: ".95rem" }}>{emp ? `باقي لك اليوم ${nf.format(left)}` : `باقي ${nf.format(left)} كوب`}</span></div>}
        </div>
      </div>
      {!disabled && <p className="lanyard-note">ارفع سطوع الشاشة واعرضها للباريستا</p>}
    </div>
  );
}
