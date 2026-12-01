// تذكير التجديد: رسالة وحدة لكل اشتراك لما يقرب يخلص (باقي يومين أو أقل، أو باقي كوبين أو أقل).
import { db } from "./db";
import { env } from "./env";
import { num } from "./format";
import { sendSmsWith, type SmsConfig } from "./sms";

export const REMIND_BEFORE_MS = 2 * 864e5;
export const REMIND_CUPS = 2;

export function reminderText(p: { cafe: string; title: string; cupsLeft: number; endsAt: Date; url: string; now: Date }): string {
  const days = Math.max(0, Math.ceil((p.endsAt.getTime() - p.now.getTime()) / 864e5));
  const left = p.cupsLeft <= REMIND_CUPS
    ? (p.cupsLeft === 1 ? "باقي لك كوب واحد" : `باقي لك ${num(p.cupsLeft)} أكواب`)
    : days <= 1 ? "تنتهي بكرة" : `تنتهي بعد ${num(days)} أيام`;
  return `نجد باي: باقتك «${p.title}» في ${p.cafe} ${left}. جدّدها من: ${p.url}`;
}

export async function sendRenewalReminders(now = new Date(), sms: SmsConfig = env.smsConfig()): Promise<number> {
  const due = await db.subscription.findMany({
    where: {
      status: "active",
      reminderSentAt: null,
      cupsLeft: { gt: 0 },
      endsAt: { gt: now },
      OR: [{ endsAt: { lte: new Date(now.getTime() + REMIND_BEFORE_MS) } }, { cupsLeft: { lte: REMIND_CUPS } }],
    },
    include: { cafe: true, customer: true },
    take: 200,
  });
  let sent = 0;
  for (const s of due) {
    // جدّد قبل التذكير؟ نعتبره مرسول وما نزعجه
    const renewed = await db.subscription.count({
      where: { customerId: s.customerId, cafeId: s.cafeId, id: { not: s.id }, createdAt: { gt: s.createdAt }, status: "active" },
    });
    // نحجز التذكير قبل الإرسال، فما ينرسل مرتين لو اشتغلت المهمة من مكانين
    const claim = await db.subscription.updateMany({ where: { id: s.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (claim.count !== 1 || renewed > 0 || s.cafe.status !== "approved") continue;
    const url = `${env.appUrl.replace(/\/$/, "")}/c/${s.cafe.slug}`;
    try {
      await sendSmsWith(sms, s.customer.phone, reminderText({ cafe: s.cafe.name, title: s.title, cupsLeft: s.cupsLeft, endsAt: s.endsAt!, url, now }));
      sent++;
    } catch (e) {
      console.error("reminder sms failed", s.id, e);
      // نرجّعه عشان يتجرب في الدورة الجاية
      await db.subscription.updateMany({ where: { id: s.id, reminderSentAt: now }, data: { reminderSentAt: null } });
    }
  }
  return sent;
}
