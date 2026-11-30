// الرمز المتغير اللي يعرضه المشترك للباريستا.
// الشكل: NP1.<رقم الاشتراك>.<رقم النافذة الزمنية>.<توقيع>
// التوقيع HMAC بسر عند الخادم بس، فما أحد يقدر يصنع رمز صالح بنفسه،
// والنافذة تتغير كل ٣٠ ثانية فصورة الشاشة القديمة ما تنفع.

import { createHmac, timingSafeEqual } from "node:crypto";

export const WINDOW_SECONDS = 30;
// نقبل النافذة الحالية والسابقة، عشان الرمز اللي تغير قبل ثانية وقت المسح ما ينرفض
const GRACE_WINDOWS = 1;

export function windowAt(nowMs: number): number {
  return Math.floor(nowMs / 1000 / WINDOW_SECONDS);
}

function sign(secret: string, subscriptionId: string, window: number): string {
  return createHmac("sha256", secret)
    .update(`${subscriptionId}.${window}`)
    .digest("base64url")
    .slice(0, 22);
}

export function makeCode(secret: string, subscriptionId: string, nowMs: number) {
  const window = windowAt(nowMs);
  const payload = `NP1.${subscriptionId}.${window}.${sign(secret, subscriptionId, window)}`;
  const expiresAtMs = (window + 1) * WINDOW_SECONDS * 1000;
  return { payload, expiresAtMs };
}

export type CodeCheck =
  | { ok: true; subscriptionId: string }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

export function checkCode(secret: string, payload: string, nowMs: number): CodeCheck {
  const parts = payload.trim().split(".");
  if (parts.length !== 4 || parts[0] !== "NP1") return { ok: false, reason: "malformed" };
  const [, subscriptionId, windowStr, sig] = parts;
  if (!/^[a-z0-9]{10,40}$/i.test(subscriptionId) || !/^\d{1,12}$/.test(windowStr)) {
    return { ok: false, reason: "malformed" };
  }
  const window = Number(windowStr);
  const expected = Buffer.from(sign(secret, subscriptionId, window));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "bad_signature" };
  }
  const current = windowAt(nowMs);
  if (window > current || current - window > GRACE_WINDOWS) return { ok: false, reason: "expired" };
  return { ok: true, subscriptionId };
}
