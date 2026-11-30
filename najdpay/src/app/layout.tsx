import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

const thmanyah = localFont({
  src: [
    { path: "./fonts/thmanyahsans-Regular.woff2", weight: "400" },
    { path: "./fonts/thmanyahsans-Medium.woff2", weight: "500" },
    { path: "./fonts/thmanyahsans-Bold.woff2", weight: "700" },
  ],
  variable: "--font-thmanyah",
  display: "swap",
});

export const metadata: Metadata = {
  title: "نجد باي",
  description: "اشتراكات القهوة الشهرية للمقاهي",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={thmanyah.variable}>
        {env.demoMode && (
          <div style={{ background: "var(--saffron-soft)", color: "var(--saffron)", textAlign: "center", fontWeight: 700, fontSize: ".88rem", padding: "8px 16px" }}>
            نسخة تجريبية: الدفع وهمي ورمز التحقق يظهر على الشاشة
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
