// أوقات بتوقيت الرياض (UTC+3، بدون توقيت صيفي)
const OFFSET = 3 * 3600e3;

export function riyadhDayStart(now = new Date()): Date {
  const r = new Date(now.getTime() + OFFSET);
  r.setUTCHours(0, 0, 0, 0);
  return new Date(r.getTime() - OFFSET);
}

export function riyadhMonthStart(now = new Date()): Date {
  const r = new Date(now.getTime() + OFFSET);
  r.setUTCDate(1);
  r.setUTCHours(0, 0, 0, 0);
  return new Date(r.getTime() - OFFSET);
}

// الشهر بصيغة 2026-12
export function riyadhPeriod(now = new Date()): string {
  const r = new Date(now.getTime() + OFFSET);
  return `${r.getUTCFullYear()}-${String(r.getUTCMonth() + 1).padStart(2, "0")}`;
}

// أيام الدوام التقريبية في الشهر لحساب فاتورة الشركة
export const WORK_DAYS = 22;
