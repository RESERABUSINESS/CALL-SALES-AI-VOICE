// جلسات بسيطة موقّعة في كوكي. نوعين: عميل (np_c) وطاقم المقهى (np_s).
import { cookies } from "next/headers";
import { env } from "./env";
import { hmac, safeEqual } from "./crypto";

type Kind = "customer" | "staff" | "admin";
const NAME: Record<Kind, string> = { customer: "np_c", staff: "np_s", admin: "np_a" };
const TTL_DAYS: Record<Kind, number> = { customer: 60, staff: 14, admin: 1 };

export function encodeSession(secret: string, id: string, expMs: number): string {
  const body = Buffer.from(JSON.stringify({ id, exp: expMs })).toString("base64url");
  return `${body}.${hmac(secret, body)}`;
}

export function decodeSession(secret: string, token: string | undefined, nowMs: number): string | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(hmac(secret, body), sig)) return null;
  try {
    const { id, exp } = JSON.parse(Buffer.from(body, "base64url").toString());
    if (typeof id !== "string" || typeof exp !== "number" || exp < nowMs) return null;
    return id;
  } catch {
    return null;
  }
}

export function setSession(kind: Kind, id: string) {
  const exp = Date.now() + TTL_DAYS[kind] * 864e5;
  cookies().set(NAME[kind], encodeSession(env.sessionSecret() + kind, id, exp), {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
    expires: new Date(exp),
  });
}

export function getSession(kind: Kind): string | null {
  return decodeSession(env.sessionSecret() + kind, cookies().get(NAME[kind])?.value, Date.now());
}

export function clearSession(kind: Kind) {
  cookies().delete(NAME[kind]);
}
