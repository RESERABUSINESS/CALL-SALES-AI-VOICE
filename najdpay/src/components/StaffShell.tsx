import Link from "next/link";
import LogoutButton from "./LogoutButton";

type Props = { cafeName: string; staffName: string; role: string; current: "scan" | "subs" | "menu"; children: React.ReactNode };

export default function StaffShell({ cafeName, staffName, role, current, children }: Props) {
  const links = [
    { key: "scan", href: "/cafe", label: "الماسح واليوم" },
    { key: "subs", href: "/cafe/subscribers", label: "المشتركين" },
    ...(role === "owner" ? [{ key: "menu", href: "/cafe/menu", label: "القائمة والباقات" }] : []),
  ];
  return (
    <main className="page">
      <div className="top">
        <div>
          <span className="brand">{cafeName}</span>
          <p className="muted small">{staffName} · {role === "owner" ? "صاحب المقهى" : "باريستا"}</p>
        </div>
        <LogoutButton kind="staff" />
      </div>
      <nav className="nav" aria-label="أقسام المقهى">
        {links.map((l) => (
          <Link key={l.key} href={l.href} aria-current={current === l.key ? "page" : undefined}>{l.label}</Link>
        ))}
      </nav>
      {children}
    </main>
  );
}
