import { body, fail, ok } from "@/lib/api";
import { hmac, safeEqual } from "@/lib/crypto";
import { env } from "@/lib/env";
import { setSession } from "@/lib/session";

// حد بسيط للمحاولات الفاشلة (لكل خادم): ٥ في ١٥ دقيقة
const fails: number[] = [];
const WINDOW = 15 * 60 * 1000;

export async function POST(req: Request) {
  const expected = env.adminPassword();
  if (!expected) return fail("لوحة المشرف غير مفعّلة.", 404);
  const now = Date.now();
  while (fails.length && now - fails[0] > WINDOW) fails.shift();
  if (fails.length >= 5) return fail("محاولات كثيرة. جرّب بعد ١٥ دقيقة.", 429);

  const b = await body<{ password?: string }>(req);
  const given = typeof b?.password === "string" ? b.password : "";
  // نقارن البصمات عشان طول الكلمة ما يبان من وقت المقارنة
  const k = env.sessionSecret() + "admin-pw";
  if (!safeEqual(hmac(k, given), hmac(k, expected))) {
    fails.push(now);
    return fail("كلمة المرور غير صحيحة.", 401);
  }
  setSession("admin", "admin");
  return ok();
}
