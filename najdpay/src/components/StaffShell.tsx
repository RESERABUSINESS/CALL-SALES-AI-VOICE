import Link from "next/link";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "./ThemeToggle";

type Props = { cafeName: string; staffName: string; role: string; current: "scan" | "subs" | "menu"; children: React.ReactNode };

export default function StaffShell({ cafeName, staffName, role, current, children }: Props) {
  const links = [
    { key: "scan", href: "/cafe", label: "الماسح واليوم" },
    { key: "subs", href: "/cafe/subscribers", label: "المشتركين" },
    ...(role === "owner" ? [{ key: "menu", href: "/cafe/menu", label: "القائمة والباقات" }] : []),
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
      <main className="cafe-content page" style={{ maxWidth: 1080, margin: 0 }}>{children}</main>
    </div>
  );
}
