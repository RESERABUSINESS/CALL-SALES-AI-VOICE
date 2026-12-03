"use client";
// ماسح الباريستا: يقرأ الرمز من الكاميرا (jsQR) ويرسله للخادم. فيه خانة لصق احتياطية.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { call } from "./post";

type Item = { name: string; surchargeHalalas: number };
type Result =
  | { ok: true; kind: "subscription"; customerName: string; title: string; cupsLeft: number; cups: number; items: Item[] }
  | { ok: true; kind: "employee"; customerName: string; companyName: string; leftToday: number; dailyLimit: number; items: Item[] }
  | { ok: false; reason: string; message: string; waitSeconds?: number; customerName?: string };

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
const nf1 = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 1 });
const label = (i: Item) => (i.surchargeHalalas > 0 ? `${i.name} (+${nf1.format(i.surchargeHalalas / 100)} ريال)` : i.name);

export default function Scanner() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const busy = useRef(false);
  const lastPayload = useRef<{ p: string; t: number }>({ p: "", t: 0 });
  const [on, setOn] = useState(false);
  const [camErr, setCamErr] = useState("");
  const [manual, setManual] = useState("");
  const [res, setRes] = useState<Result | null>(null);

  async function submit(payload: string) {
    const now = Date.now();
    // نفس الرمز قدام الكاميرا ما ينرسل مرتين خلال 4 ثواني
    if (busy.current || (payload === lastPayload.current.p && now - lastPayload.current.t < 4000)) return;
    busy.current = true;
    lastPayload.current = { p: payload, t: now };
    const r = await call<{ result?: Result }>("/api/staff/redeem", "POST", { payload });
    busy.current = false;
    if (!r.ok || !r.result) setRes({ ok: false, reason: "error", message: r.error ?? "تعذر الصرف." });
    else {
      setRes(r.result);
      if (r.result.ok) router.refresh();
    }
  }

  async function start() {
    setCamErr("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play();
      }
      setOn(true);
    } catch {
      setCamErr("ما قدرنا نفتح الكاميرا. اسمح للمتصفح باستخدامها، أو الصق الرمز تحت.");
    }
  }

  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setOn(false);
  }

  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const loop = () => {
      const v = video.current;
      if (v && v.readyState >= 2 && v.videoWidth) {
        const c = (canvas.current ??= document.createElement("canvas"));
        const w = 480, h = Math.round((v.videoHeight / v.videoWidth) * 480);
        c.width = w; c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(v, 0, 0, w, h);
          const found = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
          if (found?.data) submit(found.data);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  useEffect(() => () => stop(), []);

  return (
    <div className="card scan-grid">
      <div className="stack">
        <div className="camera">
          <video ref={video} playsInline muted hidden={!on} />
          {on && <div className="frame" />}
          {!on && <p>اضغط زر تشغيل الكاميرا ووجهها على رمز العميل</p>}
        </div>
        {on ? (
          <button className="btn btn-ghost btn-block" onClick={stop}>أوقف الكاميرا</button>
        ) : (
          <button className="btn btn-block" onClick={start}>شغّل الكاميرا</button>
        )}
        {camErr && <p className="err">{camErr}</p>}
      </div>
      <div className="stack">
        <div className={`result ${res ? (res.ok ? "ok" : "no") : "idle"}`} role="status" aria-live="polite">
          {!res && (<><strong>جاهز للمسح</strong><span>نتيجة المسح تطلع هنا.</span></>)}
          {res?.ok && (
            <>
              <strong>تم صرف كوب ✓</strong>
              {res.kind === "employee" ? (
                <span>{res.customerName} · موظف في {res.companyName} · باقي له اليوم {nf.format(res.leftToday)} من {nf.format(res.dailyLimit)}</span>
              ) : (
                <span>{res.customerName} · باقة {res.title} · باقي {nf.format(res.cupsLeft)} من {nf.format(res.cups)}</span>
              )}
              <div className="serve"><b>قدّم له: </b>{res.items.map(label).join("، ")}</div>
              <span className="small muted">حار أو بارد · حجم عادي · الحجم الكبير والإضافات على حساب العميل</span>
            </>
          )}
          {res && !res.ok && (
            <>
              <strong>ما انصرف الكوب</strong>
              <span>{res.customerName ? `${res.customerName} · ` : ""}{res.message}</span>
              {res.waitSeconds ? <span className="small">الكوب الجاي متاح بعد {nf.format(Math.ceil(res.waitSeconds / 60))} دقيقة.</span> : null}
            </>
          )}
        </div>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (manual.trim()) { lastPayload.current = { p: "", t: 0 }; submit(manual.trim()); }
          }}
        >
          <div className="field">
            <label htmlFor="manual">أو الصق الرمز</label>
            <input id="manual" dir="ltr" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="NP1...." />
          </div>
          <button className="btn btn-ghost">اصرف كوب</button>
        </form>
      </div>
    </div>
  );
}
