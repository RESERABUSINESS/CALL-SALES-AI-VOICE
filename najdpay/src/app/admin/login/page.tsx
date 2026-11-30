import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { env } from "@/lib/env";
import AdminLogin from "@/components/AdminLogin";

export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  if (isAdmin()) redirect("/admin");
  return (
    <main className="page narrow" style={{ paddingTop: 64 }}>
      {env.adminPassword() ? (
        <AdminLogin />
      ) : (
        <div className="auth-card"><h1>لوحة المشرف غير مفعّلة</h1><p className="muted small">تحتاج ضبط كلمة مرور المشرف على الخادم.</p></div>
      )}
    </main>
  );
}
