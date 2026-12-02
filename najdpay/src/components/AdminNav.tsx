import Link from "next/link";
import AdminLogout from "./AdminLogout";
import ThemeToggle from "./ThemeToggle";

// رأس لوحة المشرف: التبويبات والخروج
export default function AdminNav({ current }: { current: "cafes" | "settings" }) {
  return (
    <div className="top">
      <div className="row" style={{ gap: 14 }}>
        <b style={{ fontSize: "1.2rem" }}>لوحة المشرف</b>
        <nav className="seg" aria-label="أقسام اللوحة" style={{ minWidth: 220 }}>
          <Link href="/admin" aria-current={current === "cafes" ? "page" : undefined}>المقاهي</Link>
          <Link href="/admin/settings" aria-current={current === "settings" ? "page" : undefined}>الإعدادات</Link>
        </nav>
      </div>
      <div className="row"><ThemeToggle /><AdminLogout /></div>
    </div>
  );
}
