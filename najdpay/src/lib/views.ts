// تحويل بيانات الباقة لنص يفهمه العميل والباريستا.
import { sar } from "./format";

type Item = { name: string; surchargeHalalas: number };

export function itemLabel(i: Item) {
  return i.surchargeHalalas > 0 ? `${i.name} (+${sar(i.surchargeHalalas)})` : i.name;
}

export function itemsText(items: Item[]) {
  return items.length ? items.map(itemLabel).join("، ") : "ما فيه مشروب محدد";
}

export const RULES = "حار أو بارد · حجم عادي · الحجم الكبير والإضافات على حساب العميل";
