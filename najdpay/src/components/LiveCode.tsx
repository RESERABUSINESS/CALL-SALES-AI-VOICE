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
};
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");

export default function LiveCode({ subscriptionId, cafeName, title, cups, initialLeft, disabled, kind = "subscription", disabledText }: Props) {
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

  return (
    <div className="pass">
      <div className="pass-row"><span>{emp ? `قهوة ${title}` : `باقة ${title}`}</span><span>{cafeName}</span></div>
      <div className="pass-count"><strong className="num">{nf.format(left)}</strong><span>{emp ? `كوب باقي لك اليوم من ${nf.format(cups)}` : `كوب متبقي من ${nf.format(cups)}`}</span></div>
      <div className="dots" aria-hidden="true">
        {Array.from({ length: cups }, (_, i) => <span key={i} className={i >= left ? "used" : ""} />)}
      </div>
      {disabled ? (
        <div className="qr-box"><p className="qr-note">{disabledText ?? "الباقة خلصت أو انتهت. تقدر تشترك من جديد من صفحة المقهى."}</p></div>
      ) : (
        <div className="qr-box">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img ? <img src={img} alt="رمز الاشتراك" /> : <div style={{ width: 220, height: 220 }} />}
          <div className="timer"><i style={{ transform: `scaleX(${secs / 30})` }} /></div>
          <span className="qr-note">اعرضه للباريستا · يتجدد خلال <b className="num">{nf.format(secs)}</b> ثانية</span>
          {err && <span className="qr-note" style={{ color: "#b42318" }}>{err}</span>}
        </div>
      )}
      {flash && <div className="flash" role="status"><span>تم صرف كوب ✓</span><span style={{ fontSize: ".95rem" }}>{emp ? `باقي لك اليوم ${nf.format(left)}` : `باقي ${nf.format(left)} كوب`}</span></div>}
    </div>
  );
}
