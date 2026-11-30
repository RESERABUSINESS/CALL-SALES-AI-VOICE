// قواعد صرف الكوب. دالة صافية بدون قاعدة بيانات عشان نختبرها بسهولة.

export const COOLDOWN_MS = 15 * 60 * 1000;

export type RedeemInput = {
  staffCafeId: string;
  sub: {
    cafeId: string;
    status: string;
    cupsLeft: number;
    endsAt: Date | null;
    lastRedeemAt: Date | null;
  };
  now: Date;
  cooldownMs?: number;
};

export type RedeemDecision =
  | { ok: true }
  | { ok: false; reason: "wrong_cafe" | "inactive" | "expired" | "empty" }
  | { ok: false; reason: "cooldown"; waitSeconds: number };

export function decideRedeem({ staffCafeId, sub, now, cooldownMs = COOLDOWN_MS }: RedeemInput): RedeemDecision {
  if (sub.cafeId !== staffCafeId) return { ok: false, reason: "wrong_cafe" };
  if (sub.status !== "active") return { ok: false, reason: "inactive" };
  if (sub.endsAt && sub.endsAt.getTime() <= now.getTime()) return { ok: false, reason: "expired" };
  if (sub.cupsLeft <= 0) return { ok: false, reason: "empty" };
  if (sub.lastRedeemAt) {
    const since = now.getTime() - sub.lastRedeemAt.getTime();
    if (since < cooldownMs) return { ok: false, reason: "cooldown", waitSeconds: Math.ceil((cooldownMs - since) / 1000) };
  }
  return { ok: true };
}

// قواعد كوب الموظف: حساب الشركة فعّال، نفس المقهى، ما تعدّى الحد اليومي، وفترة انتظار بين الأكواب
export type EmployeeRedeemInput = {
  staffCafeId: string;
  employee: { active: boolean; lastRedeemAt: Date | null };
  company: { cafeId: string; status: string; dailyLimit: number };
  usedToday: number;
  now: Date;
  cooldownMs?: number;
};

export type EmployeeRedeemDecision =
  | { ok: true }
  | { ok: false; reason: "wrong_cafe" | "employee_off" | "company_paused" | "daily_limit" }
  | { ok: false; reason: "cooldown"; waitSeconds: number };

export function decideEmployeeRedeem({ staffCafeId, employee, company, usedToday, now, cooldownMs = COOLDOWN_MS }: EmployeeRedeemInput): EmployeeRedeemDecision {
  if (company.cafeId !== staffCafeId) return { ok: false, reason: "wrong_cafe" };
  if (company.status !== "active") return { ok: false, reason: "company_paused" };
  if (!employee.active) return { ok: false, reason: "employee_off" };
  if (usedToday >= company.dailyLimit) return { ok: false, reason: "daily_limit" };
  if (employee.lastRedeemAt) {
    const since = now.getTime() - employee.lastRedeemAt.getTime();
    if (since < cooldownMs) return { ok: false, reason: "cooldown", waitSeconds: Math.ceil((cooldownMs - since) / 1000) };
  }
  return { ok: true };
}

export const REASON_AR: Record<string, string> = {
  employee_off: "الموظف موقوف من حساب الشركة.",
  company_paused: "حساب الشركة موقوف مؤقتًا.",
  daily_limit: "الموظف أخذ حده اليومي من قهوة الشركة.",
  malformed: "هذا مو رمز نجد باي.",
  bad_signature: "الرمز غير صحيح. اطلب من العميل يفتح اشتراكه من جواله.",
  expired: "الرمز منتهي، غالبًا صورة قديمة. اطلب من العميل يفتح اشتراكه من جواله.",
  not_found: "الاشتراك غير موجود.",
  wrong_cafe: "الاشتراك تابع لمقهى ثاني.",
  inactive: "الاشتراك غير فعّال.",
  empty: "الباقة خلصت. العميل يقدر يجدد أو يدفع الكوب بالطريقة العادية.",
  cooldown: "صُرف كوب لهذا الاشتراك قبل شوي.",
  race: "صُرف كوب لهذا الاشتراك للتو من جهاز ثاني.",
};
