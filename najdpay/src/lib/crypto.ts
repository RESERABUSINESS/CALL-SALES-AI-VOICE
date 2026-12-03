import { createHmac, randomInt, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

export function hmac(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// للرقم السري للطاقم
export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("base64url");
  const h = scryptSync(pin, salt, 32).toString("base64url");
  return `s1$${salt}$${h}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [v, salt, h] = stored.split("$");
  if (v !== "s1" || !salt || !h) return false;
  return safeEqual(scryptSync(pin, salt, 32).toString("base64url"), h);
}

export function randomDigits(n: number): string {
  let s = "";
  for (let i = 0; i < n; i++) s += String(randomInt(0, 10));
  return s;
}

// رقم سري سهل التخمين: أرقام متكررة أو متسلسلة
export const weakPin = (pin: string) => /^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin);
