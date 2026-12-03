import Link from "next/link";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "./ThemeToggle";

type Props = { cafeName: string; cafeStatus: string; staffName: string; role: string; current: "scan" | "subs" | "menu" | "companies" | "staff" | "settings" | "guide"; children: React.ReactNode };

export default function StaffShell({ cafeName, cafeStatus, staffName, role, current, children }: Props) {
  const links = [
    { key: "scan", href: "/cafe", label: "الماسح واليوم" },
    { key: "subs", href: "/cafe/subscribers", label: "المشتركين" },
    ...(role === "owner"
      ? [
          { key: "menu", href: "/cafe/menu", label: "القائمة والباقات" },
          { key: "companies", href: "/cafe/companies", label: "الشركات" },
          { key: "staff", href: "/cafe/staff", label: "الموظفين" },
          { key: "settings", href: "/cafe/settings", label: "الإعدادات والدفع" },
        ]
      : []),
    { key: "guide", href: "/cafe/guide", label: "طريقة التشغيل" },
  ];
  return (
    <div className="cafe-frame">
      <aside className="cafe-side">
        <div className="brand-c">
          <b>{cafeName}</b>
          <span>نجد باي للمقاهي</span>
        </div>
        <nav aria-label="أقسام المقهى">
          {links.map((l) => (
            <Link key={l.key} href={l.href} aria-current={current === l.key ? "page" : undefined}>{l.label}</Link>
          ))}
        </nav>
        <div className="who">
          <div>
            <div>{staffName}</div>
            <div className="muted">{role === "owner" ? "صاحب المقهى" : "باريستا"}</div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <ThemeToggle />
            <LogoutButton kind="staff" />
          </div>
        </div>
      </aside>
      <main className="cafe-content page" style={{ maxWidth: 1080, margin: 0 }}>
        {cafeStatus === "pending" && (
          <div className="status-note">
            <b>صفحتك لسا ما تفعّلت</b>
            <span>جهّز قائمتك وباقاتك، وبعدها اربط بوابة الدفع من <Link href="/cafe/settings">الإعدادات والدفع</Link>. أول ما ينربط المفتاح تتفعّل صفحتك للعملاء تلقائي.</span>
          </div>
        )}
        {cafeStatus === "suspended" && (
          <div className="status-note bad">
            <b>المقهى موقوف مؤقتًا</b>
            <span>صفحتك مخفية عن العملاء ولا تستقبل اشتراكات جديدة. تواصل مع فريق نجد باي.</span>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
