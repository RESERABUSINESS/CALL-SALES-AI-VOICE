// تشفير مفاتيح الدفع قبل حفظها في قاعدة البيانات (AES-256-GCM).
// المفتاح الرئيسي في متغير PAYMENT_KEYS_SECRET على الخادم، ولا ينحفظ في قاعدة البيانات.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function masterKey(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

export function seal(secret: string, plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", masterKey(secret), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `v1.${iv.toString("base64url")}.${c.getAuthTag().toString("base64url")}.${enc.toString("base64url")}`;
}

export function open(secret: string, sealed: string): string | null {
  const [v, iv, tag, data] = sealed.split(".");
  if (v !== "v1" || !iv || !tag || !data) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", masterKey(secret), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// للعرض فقط: أول وآخر حروف المفتاح
export function mask(key: string): string {
  return key.length <= 10 ? "••••" : `${key.slice(0, 7)}…${key.slice(-4)}`;
}
