import type { Metadata } from "next";

export const metadata: Metadata = { title: "لوحة المشرف · نجد باي", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="cafe-app" style={{ minHeight: "100vh" }}>{children}</div>;
}
