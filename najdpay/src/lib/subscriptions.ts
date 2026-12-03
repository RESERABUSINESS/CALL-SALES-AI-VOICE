// عمليات الاشتراك: إنشاء طلب دفع، تفعيل بعد الدفع، وصرف كوب.
import { db } from "./db";
import { env } from "./env";
import { checkCode } from "./code";
import { decideRedeem, COOLDOWN_MS } from "./rules";
import { EMP_PREFIX, redeemEmployee, type EmployeeRedeemResult } from "./companies";
import { checkPaymentLink, createPaymentLink, createProduct } from "./streampay";
import { open } from "./vault";
import { getSettings } from "./settings";
import { createInvoice, fetchInvoice, isPaidInFull } from "./moyasar";
import { isGateway, type GatewayId } from "./gateways";

export const PERIOD_DAYS = 30;

export type SnapshotItem = { name: string; surchargeHalalas: number };

export async function startCheckout(customerId: string, packageId: string) {
  const pkg = await db.package.findUnique({
    where: { id: packageId },
    include: { items: { include: { menuItem: true } }, cafe: true },
  });
  if (!pkg || !pkg.active) return { ok: false as const, error: "الباقة غير متاحة." };
  if (pkg.cafe.status !== "approved") return { ok: false as const, error: "المقهى لسا ما بدأ يستقبل اشتراكات." };
  if (env.paymentsProvider === "mock" && !(await getSettings()).mockPayAllowed) return { ok: false as const, error: "الدفع لسا ما تفعّل. جرّب قريب." };
  if (!pkg.items.length) return { ok: false as const, error: "الباقة ما فيها مشروبات." };
  const active = await db.subscription.findFirst({
    where: { customerId, cafeId: pkg.cafeId, status: "active", endsAt: { gt: new Date() }, cupsLeft: { gt: 0 } },
  });
  if (active) return { ok: false as const, error: "عندك اشتراك فعّال في هذا المقهى. تقدر تشترك من جديد لما يخلص." };

  // بوابة حقيقية: لازم المقهى يكون رابط حساب الدفع الخاص فيه
  let cafeKey: string | null = null;
  const gateway = pkg.cafe.paymentProvider;
  if (env.paymentsProvider === "live") {
    cafeKey = pkg.cafe.paymentKeyEnc ? open(env.paymentKeysSecret(), pkg.cafe.paymentKeyEnc) : null;
    if (!cafeKey || !isGateway(gateway)) return { ok: false as const, error: "المقهى لسا ما ربط حساب الدفع. جرّب لاحقًا." };
  }
  const provider = env.paymentsProvider === "live" ? (gateway as GatewayId) : "mock";

  const snapshot: SnapshotItem[] = pkg.items
    .map((i) => i.menuItem)
    .sort((a, b) => a.sort - b.sort)
    .map((m) => ({ name: m.name, surchargeHalalas: m.surchargeHalalas }));

  const sub = await db.subscription.create({
    data: {
      cafeId: pkg.cafeId,
      customerId,
      packageId: pkg.id,
      status: "pending",
      title: pkg.title,
      cups: pkg.cups,
      cupsLeft: pkg.cups,
      priceHalalas: pkg.priceHalalas,
      itemsSnapshot: snapshot,
      payments: { create: { amountHalalas: pkg.priceHalalas, provider, status: "pending" } },
    },
    include: { payments: true },
  });
  const payment = sub.payments[0];

  if (env.paymentsProvider === "mock") return { ok: true as const, redirect: `/pay/mock/${payment.id}` };

  const back = `${env.appUrl.replace(/\/$/, "")}/pay/return/${payment.id}`;
  try {
    if (provider === "moyasar") {
      // ميسر: فاتورة بمبلغ الباقة، والعميل يرجع لصفحة التأكيد عندنا
      const inv = await createInvoice(cafeKey!, { amountHalalas: pkg.priceHalalas, description: `${pkg.cafe.name} · باقة ${pkg.title} · ${pkg.cups} كوب`, returnUrl: back, paymentId: payment.id });
      await db.payment.update({ where: { id: payment.id }, data: { providerRef: inv.id } });
      return { ok: true as const, redirect: inv.url! };
    }
    // ستريم باي: رابط دفع على حساب المقهى
    let productId = pkg.spProductId;
    if (!productId || pkg.spProductPrice !== pkg.priceHalalas) {
      productId = await createProduct(cafeKey!, { name: `${pkg.cafe.name} · باقة ${pkg.title} · ${pkg.cups} كوب`, priceHalalas: pkg.priceHalalas });
      await db.package.update({ where: { id: pkg.id }, data: { spProductId: productId, spProductPrice: pkg.priceHalalas } });
    }
    const link = await createPaymentLink(cafeKey!, {
      productId,
      name: `${pkg.cafe.name} · ${pkg.title}`,
      successUrl: back,
      failureUrl: `${back}?f=1`,
      paymentId: payment.id,
    });
    await db.payment.update({ where: { id: payment.id }, data: { providerRef: link.id } });
    return { ok: true as const, redirect: link.url };
  } catch (e) {
    console.error(`${provider} checkout failed`, e);
    await db.payment.update({ where: { id: payment.id }, data: { status: "failed" } });
    await db.subscription.update({ where: { id: sub.id }, data: { status: "cancelled" } });
    return { ok: false as const, error: "تعذر فتح صفحة الدفع. جرّب بعد شوي." };
  }
}

// نسأل البوابة نفسها عن حالة الفاتورة قبل ما نفعّل أي اشتراك. ما نعتمد على رابط الرجوع.
export async function confirmPayment(paymentId: string): Promise<"paid" | "pending" | "failed"> {
  const payment = await db.payment.findUnique({ where: { id: paymentId }, include: { subscription: { include: { cafe: true } } } });
  if (!payment) return "failed";
  if (payment.status !== "pending") return payment.status === "paid" ? "paid" : "failed";
  if (!isGateway(payment.provider) || !payment.providerRef) return "pending";
  const enc = payment.subscription.cafe.paymentKeyEnc;
  const key = enc ? open(env.paymentKeysSecret(), enc) : null;
  if (!key) return "pending";
  // المفتاح الحالي لازم يكون لنفس البوابة اللي انفتحت عليها الدفعة
  if (payment.subscription.cafe.paymentProvider !== payment.provider) return "pending";
  const r = payment.provider === "moyasar"
    ? await fetchInvoice(key, payment.providerRef).then((inv) => (isPaidInFull(inv, payment.amountHalalas) ? "paid" : inv.status === "paid" ? "review" : "unpaid"))
    : await checkPaymentLink(key, payment.providerRef, payment.amountHalalas);
  if (r === "paid") {
    await markPaymentPaid(payment.id);
    return "paid";
  }
  if (r === "review") console.error(`${payment.provider} payment needs review`, payment.id);
  // رابط الدفع ينتهي بعد ساعة. بعدها بيوم ما ندوّر عليه، والطلب المعلّق ينقفل.
  if (r === "unpaid" && Date.now() - payment.createdAt.getTime() > 26 * 3600e3) {
    await markPaymentFailed(payment.id);
    return "failed";
  }
  return "pending";
}

// لو العميل قفل المتصفح قبل ما يرجع، نتأكد من دفعاته المعلقة لما يفتح اشتراكاته
export async function reconcileCustomer(customerId: string) {
  const since = new Date(Date.now() - 3 * 24 * 3600e3);
  const pending = await db.payment.findMany({
    where: { status: "pending", provider: { in: ["streampay", "moyasar"] }, createdAt: { gte: since }, subscription: { customerId } },
    select: { id: true },
    take: 5,
  });
  for (const p of pending) {
    try { await confirmPayment(p.id); } catch (e) { console.error("reconcile failed", e); }
  }
}

// تُستدعى من صفحة الدفع التجريبية الحين، ومن إشعار البوابة (webhook) لاحقًا.
export async function markPaymentPaid(paymentId: string, providerRef?: string) {
  return db.$transaction(async (tx) => {
    const res = await tx.payment.updateMany({
      where: { id: paymentId, status: "pending" },
      data: { status: "paid", paidAt: new Date(), providerRef },
    });
    if (res.count !== 1) return null; // مدفوع من قبل، أو غير موجود
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const now = new Date();
    // اشتراك جديد يلغي أي اشتراك فعّال سابق لنفس العميل في نفس المقهى
    const sub = await tx.subscription.findUniqueOrThrow({ where: { id: payment.subscriptionId } });
    await tx.subscription.updateMany({
      where: { customerId: sub.customerId, cafeId: sub.cafeId, status: "active", id: { not: sub.id } },
      data: { status: "ended" },
    });
    return tx.subscription.update({
      where: { id: sub.id },
      data: { status: "active", startsAt: now, endsAt: new Date(now.getTime() + PERIOD_DAYS * 864e5) },
    });
  });
}

export async function markPaymentFailed(paymentId: string) {
  await db.payment.updateMany({ where: { id: paymentId, status: "pending" }, data: { status: "failed" } });
}

export type RedeemResult =
  | { ok: true; kind: "subscription"; customerName: string; title: string; cupsLeft: number; cups: number; items: SnapshotItem[] }
  | EmployeeRedeemResult
  | { ok: false; reason: string; waitSeconds?: number; customerName?: string };

export async function redeem(staff: { id: string; cafeId: string }, payload: string, now = new Date()): Promise<RedeemResult> {
  const code = checkCode(env.codeSecret(), payload, now.getTime());
  if (!code.ok) return { ok: false, reason: code.reason };
  if (code.subscriptionId.startsWith(EMP_PREFIX)) return redeemEmployee(staff, code.subscriptionId.slice(EMP_PREFIX.length), now);

  const sub = await db.subscription.findUnique({
    where: { id: code.subscriptionId },
    include: { customer: true },
  });
  if (!sub) return { ok: false, reason: "not_found" };

  const decision = decideRedeem({ staffCafeId: staff.cafeId, sub, now });
  if (!decision.ok) {
    return { ok: false, reason: decision.reason, customerName: sub.customer.name || "عميل", waitSeconds: "waitSeconds" in decision ? decision.waitSeconds : undefined };
  }

  // تحديث مشروط في جملة وحدة: لو جهازين مسحوا بنفس اللحظة، واحد بس ينجح
  const cutoff = new Date(now.getTime() - COOLDOWN_MS);
  const done = await db.$transaction(async (tx) => {
    const upd = await tx.subscription.updateMany({
      where: {
        id: sub.id,
        status: "active",
        cupsLeft: { gt: 0 },
        OR: [{ lastRedeemAt: null }, { lastRedeemAt: { lte: cutoff } }],
      },
      data: { cupsLeft: { decrement: 1 }, lastRedeemAt: now },
    });
    if (upd.count !== 1) return null;
    await tx.redemption.create({ data: { subscriptionId: sub.id, staffId: staff.id, createdAt: now } });
    return tx.subscription.findUniqueOrThrow({ where: { id: sub.id } });
  });
  if (!done) return { ok: false, reason: "race", customerName: sub.customer.name || "عميل" };

  return {
    ok: true,
    kind: "subscription",
    customerName: sub.customer.name || "عميل",
    title: done.title,
    cups: done.cups,
    cupsLeft: done.cupsLeft,
    items: done.itemsSnapshot as SnapshotItem[],
  };
}
