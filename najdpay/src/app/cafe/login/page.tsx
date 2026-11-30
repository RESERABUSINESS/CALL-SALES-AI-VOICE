import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import StaffLogin from "@/components/StaffLogin";
import ThemeToggle from "@/components/ThemeToggle";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/cafe");
  return (
    <div className="cafe-login">
      <section className="cafe-login-art">
        <div>
          <b style={{ fontSize: "1.3rem" }}>نجد باي للمقاهي</b>
        </div>
        <div className="stack" style={{ gap: 14, maxWidth: 440 }}>
          <h1 style={{ fontSize: "2rem" }}>اشتراكات قهوتك، من جوال المحل</h1>
          <p>امسح رمز المشترك، وتابع الدخل المقدم، وعدّل الباقات والمشروبات في أي وقت.</p>
        </div>
        <p className="small">للدعم والانضمام: تواصل مع فريق نجد باي.</p>
      </section>
      <section className="cafe-login-form">
        <div className="stack" style={{ width: "100%", maxWidth: 400 }}>
          <div className="row" style={{ justifyContent: "flex-end" }}><ThemeToggle /></div>
          <StaffLogin demo={env.demoMode} />
        </div>
      </section>
    </div>
  );
}
