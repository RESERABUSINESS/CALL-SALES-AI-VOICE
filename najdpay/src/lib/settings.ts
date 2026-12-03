// إعدادات التشغيل: اللي يحفظه المشرف من اللوحة يغلب، والفاضي يرجع لمتغيرات Railway.
// نخزّنها في الذاكرة 15 ثانية عشان ما نقرأ القاعدة مع كل طلب.
import { db } from "./db";
import { env } from "./env";

export type Settings = {
  demoMode: boolean;
  // الدفع الوهمي مسموح بس في التطوير أو الوضع التجريبي
  mockPayAllowed: boolean;
  // الرمز يطلع على الشاشة: بس في الوضع التجريبي
  otpEcho: boolean;
  otpMethod: "sms" | "whatsapp";
  remindersOn: boolean;
  remindDays: number;
  remindCups: number;
  // من وين جت قيمة الوضع التجريبي: من اللوحة أو من Railway
  demoFrom: "panel" | "env";
};

export type SettingsInput = {
  demoMode?: boolean | null;
  otpMethod?: "sms" | "whatsapp" | null;
  remindersOn?: boolean;
  remindDays?: number;
  remindCups?: number;
};

const TTL = 15_000;
let cache: { at: number; value: Settings } | null = null;

export function resolveSettings(row: {
  demoMode: boolean | null; otpMethod: string | null; remindersOn: boolean; remindDays: number; remindCups: number;
} | null): Settings {
  const demoMode = row?.demoMode ?? env.demoMode;
  const envMethod = env.otpConfig()?.method ?? "sms";
  return {
    demoMode,
    mockPayAllowed: !env.isProd || demoMode,
    otpEcho: demoMode || (!env.isProd && process.env.OTP_DEV_ECHO === "1"),
    otpMethod: row?.otpMethod === "whatsapp" || row?.otpMethod === "sms" ? row.otpMethod : envMethod,
    remindersOn: row?.remindersOn ?? true,
    remindDays: row?.remindDays ?? 2,
    remindCups: row?.remindCups ?? 2,
    demoFrom: row?.demoMode == null ? "env" : "panel",
  };
}

export async function getSettings(): Promise<Settings> {
  if (cache && Date.now() - cache.at < TTL) return cache.value;
  const row = await db.appSettings.findUnique({ where: { id: "main" } });
  const value = resolveSettings(row);
  cache = { at: Date.now(), value };
  return value;
}

export function validateSettings(b: unknown): SettingsInput | string {
  if (!b || typeof b !== "object") return "طلب غير صحيح.";
  const x = b as Record<string, unknown>;
  const out: SettingsInput = {};
  if ("demoMode" in x) {
    if (x.demoMode !== null && typeof x.demoMode !== "boolean") return "قيمة الوضع التجريبي غير صحيحة.";
    out.demoMode = x.demoMode as boolean | null;
  }
  if ("otpMethod" in x) {
    if (x.otpMethod !== null && x.otpMethod !== "sms" && x.otpMethod !== "whatsapp") return "طريقة إرسال الرمز غير صحيحة.";
    out.otpMethod = x.otpMethod as "sms" | "whatsapp" | null;
  }
  if ("remindersOn" in x) {
    if (typeof x.remindersOn !== "boolean") return "قيمة التذكير غير صحيحة.";
    out.remindersOn = x.remindersOn;
  }
  if ("remindDays" in x) {
    if (!Number.isInteger(x.remindDays) || (x.remindDays as number) < 1 || (x.remindDays as number) > 7) return "أيام التذكير من 1 إلى 7.";
    out.remindDays = x.remindDays as number;
  }
  if ("remindCups" in x) {
    if (!Number.isInteger(x.remindCups) || (x.remindCups as number) < 0 || (x.remindCups as number) > 5) return "أكواب التذكير من 0 إلى 5.";
    out.remindCups = x.remindCups as number;
  }
  return out;
}

export async function saveSettings(input: SettingsInput): Promise<Settings> {
  await db.appSettings.upsert({ where: { id: "main" }, create: { id: "main", ...input }, update: input });
  cache = null;
  return getSettings();
}
