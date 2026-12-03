// بطاقة الباقة كما يشوفها العميل. نفس البطاقة تطلع لصاحب المقهى كمعاينة وهو يعدّل.
import { num, sar, savingPercent } from "@/lib/format";

type Item = { name: string; surchargeHalalas: number };
type Props = {
  title: string;
  cups: number;
  priceHalalas: number;
  normalCupHalalas: number;
  items: Item[];
  best?: boolean;
  current?: boolean;
  action?: React.ReactNode;
};

export default function PackageView({ title, cups, priceHalalas, normalCupHalalas, items, best, current, action }: Props) {
  const save = savingPercent(priceHalalas, cups, normalCupHalalas);
  const perCup = cups > 0 ? Math.round(priceHalalas / cups) : 0;
  return (
    <article className={`pkg2${best ? " best" : ""}${current ? " current" : ""}`}>
      <header className="pkg2-head">
        <div>
          <p className="pkg2-title">
            باقة {title}
            {best && <span className="tag">الأوفر</span>}
            {current && <span className="tag">اشتراكك الحالي</span>}
          </p>
          <p className="pkg2-cups"><b className="num">{num(cups)}</b> كوب بالشهر</p>
        </div>
        <div className="pkg2-price">
          <b className="num">{sar(priceHalalas)}</b>
          <span>شهريًا</span>
        </div>
      </header>

      <div className="pkg2-save">
        <span>الكوب عليك بـ<b className="num">{sar(perCup)}</b> بدل {sar(normalCupHalalas)}</span>
        {save > 0 && <span className="pkg2-chip">توفّر <bdi dir="ltr">{num(save)}%</bdi></span>}
      </div>

      <div>
        <p className="pkg2-label">المشروبات المشمولة</p>
        <ul className="pkg2-items">
          {items.map((i) => (
            <li key={i.name} className={i.surchargeHalalas > 0 ? "extra" : ""}>
              {i.name}
              {i.surchargeHalalas > 0 && <small>+{sar(i.surchargeHalalas)}</small>}
            </li>
          ))}
          {!items.length && <li className="none">ما فيه مشروبات مختارة</li>}
        </ul>
      </div>

      <ul className="pkg2-rules">
        <li>حار أو بارد</li>
        <li>حجم عادي</li>
        <li>الحجم الكبير والإضافات تدفعها عند الكاشير</li>
      </ul>

      {action && <div>{action}</div>}
    </article>
  );
}
