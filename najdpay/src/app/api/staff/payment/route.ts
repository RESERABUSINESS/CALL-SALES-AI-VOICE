// صاحب المقهى يربط بوابة الدفع بنفسه: نتأكد من المفتاح مع البوابة، نحفظه مشفّر، ونفعّل المقهى تلقائي.
import { body, fail, ok } from "@/lib/api";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { GATEWAYS, isGateway } from "@/lib/gateways";
import { mask, open, seal } from "@/lib/vault";

// حد بسيط لمحاولات الربط (لكل خادم): 10 بالساعة لكل مقهى
const tries = new Map<string, number[]>();

export async function POST(req: Request) {
  const owner = await requireOwner();
  if (!owner) return fail("لصاحب المقهى بس.", 403);
  const cafe = owner.cafe;
  const b = await body<{ provider?: string; key?: string }>(req);
  if (!isGateway(b?.provider)) return fail("اختر بوابة الدفع.");
  const g = GATEWAYS[b.provider];
  const key = typeof b.key === "string" ? b.key.trim() : "";
  if (!g.keyRe.test(key)) return fail(`${g.keyLabel} غير صحيح. انسخه كامل من لوحة ${g.name}.`);

  const now = Date.now();
  const recent = (tries.get(cafe.id) ?? []).filter((t) => now - t < 3600e3);
  if (recent.length >= 10) return fail("محاولات كثيرة. جرّب بعد ساعة.", 429);
  tries.set(cafe.id, [...recent, now]);

  let valid: boolean;
  try {
    valid = await g.verify(key);
  } catch (e) {
    console.error("gateway verify failed", b.provider, e);
    return fail(`ما قدرنا نوصل لـ${g.name} الحين. جرّب بعد شوي.`, 502);
  }
  if (!valid) return fail(`${g.name} رفضت المفتاح. تأكد إنه المفتاح الصحيح والحساب مفعّل.`);

  const oldKey = cafe.paymentKeyEnc ? open(env.paymentKeysSecret(), cafe.paymentKeyEnc) : null;
  const changed = oldKey !== key || cafe.paymentProvider !== b.provider;
  await db.$transaction(async (tx) => {
    // منتجات ستريم باي تابعة للحساب القديم، فتنعاد تلقائي بالحساب الجديد
    if (changed) await tx.package.updateMany({ where: { cafeId: cafe.id }, data: { spProductId: null, spProductPrice: null } });
    await tx.cafe.update({
      where: { id: cafe.id },
      data: {
        paymentProvider: b.provider,
        paymentKeyEnc: seal(env.paymentKeysSecret(), key),
        paymentAccount: mask(key),
        // المقهى الجديد يتفعّل تلقائي أول ما يربط الدفع. الموقوف يبقى موقوف لين المشرف يرجّعه.
        ...(cafe.status === "pending" ? { status: "approved", approvedAt: new Date() } : {}),
      },
    });
  });
  return ok({ provider: b.provider, mask: mask(key), status: cafe.status === "pending" ? "approved" : cafe.status });
}
