import LegalLinks from "@/components/LegalLinks";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function CafeAuthShell({ current, children }: { current: "login" | "join"; children: React.ReactNode }) {
  return (
    <div className="cafe-login">
      <section className="cafe-login-art">
        <b style={{ fontSize: "1.3rem" }}>نجد باي للمقاهي</b>
        <div className="stack" style={{ gap: 14, maxWidth: 440 }}>
          <h1 style={{ fontSize: "2rem" }}>اشتراكات قهوتك، من جوال المحل</h1>
          <p>امسح رمز المشترك، وتابع الدخل المقدم، وعدّل الباقات والمشروبات في أي وقت.</p>
        </div>
        <p className="small">الفلوس تنزل في حساب المقهى مباشرة عبر بوابة دفع مرخصة.</p>
      </section>
      <section className="cafe-login-form">
        <div className="stack" style={{ width: "100%", maxWidth: 420 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <nav className="seg" aria-label="الدخول أو التسجيل" style={{ flex: 1, maxWidth: 280 }}>
              <Link href="/cafe/login" aria-current={current === "login" ? "page" : undefined}>دخول</Link>
              <Link href="/cafe/join" aria-current={current === "join" ? "page" : undefined}>مقهى جديد</Link>
            </nav>
            <ThemeToggle />
          </div>
          {children}
          <LegalLinks />
        </div>
      </section>
    </div>
  );
}
