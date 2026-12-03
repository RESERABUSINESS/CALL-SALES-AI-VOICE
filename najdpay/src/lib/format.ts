const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
const nf1 = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 1 });
const dateF = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
const timeF = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" });

export const num = (n: number) => nf.format(n);
export const sar = (halalas: number) => `${nf1.format(halalas / 100)} ريال`;
export const date = (d: Date | string) => dateF.format(new Date(d));
export const time = (d: Date | string) => timeF.format(new Date(d));

// يحوّل الأرقام العربية ويقبل 05xxxxxxxx أو 5xxxxxxxx أو 9665xxxxxxxx أو +9665xxxxxxxx
export function normalizePhone(input: string): string | null {
  const p = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[\s\-()]/g, "");
  if (/^(?:\+|00)?9665\d{8}$/.test(p)) return "0" + p.slice(-9);
  if (/^05\d{8}$/.test(p)) return p;
  if (/^5\d{8}$/.test(p)) return "0" + p;
  return null;
}

export function savingPercent(priceHalalas: number, cups: number, normalCupHalalas: number): number {
  if (!cups || !normalCupHalalas) return 0;
  return Math.max(0, Math.round((1 - priceHalalas / cups / normalCupHalalas) * 100));
}
