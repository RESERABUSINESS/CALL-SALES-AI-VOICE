// بوابات الدفع اللي يقدر المقهى يربطها بنفسه. الفلوس تنزل في حساب المقهى مباشرة.
import { verifyMoyasarKey } from "./moyasar";
import { verifyStreamPayKey } from "./streampay";

export type GatewayId = "streampay" | "moyasar";

export const GATEWAYS: Record<GatewayId, { name: string; keyLabel: string; keyHint: string; where: string; keyRe: RegExp; verify: (key: string) => Promise<boolean> }> = {
  streampay: {
    name: "ستريم باي",
    keyLabel: "مفتاح API",
    keyHint: "من لوحة ستريم باي: الإعدادات ← مفاتيح API",
    where: "https://streampay.sa",
    keyRe: /^[A-Za-z0-9_\-.:]{20,300}$/,
    verify: verifyStreamPayKey,
  },
  moyasar: {
    name: "ميسر",
    keyLabel: "المفتاح السري (Secret key)",
    keyHint: "من لوحة ميسر: الإعدادات ← مفاتيح API. يبدأ بـ sk_live_",
    where: "https://moyasar.com",
    keyRe: /^sk_(live|test)_[A-Za-z0-9]{16,120}$/,
    verify: verifyMoyasarKey,
  },
};

export const isGateway = (x: unknown): x is GatewayId => x === "streampay" || x === "moyasar";
export const gatewayName = (x: string | null | undefined) => (isGateway(x) ? GATEWAYS[x].name : "");
