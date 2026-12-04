import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import "./globals.css";
import { getSettings } from "@/lib/settings";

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

// خط نقطي للأرقام في بطاقة الاشتراك (Silkscreen، رخصة SIL OFL)
const pixel = localFont({ src: "./fonts/Silkscreen-Bold.ttf", weight: "700", variable: "--font-pixel", display: "swap" });

export const metadata: Metadata = {
  title: "نجد باي",
  description: "اشتراكات القهوة الشهرية للمقاهي",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // الوضع المحفوظ: فاتح أو ليلي. بدونه يتبع إعداد الجهاز.
  const theme = cookies().get("np_theme")?.value;
  const dataTheme = theme === "light" || theme === "dark" ? theme : undefined;
  return (
    <html lang="ar" dir="rtl" data-theme={dataTheme}>
      <body className={`${thmanyah.variable} ${pixel.variable}`}>
        {(await getSettings()).demoMode && <div className="demo-bar">نسخة تجريبية: الدفع وهمي ورمز التحقق يظهر على الشاشة</div>}
        {children}
      </body>
    </html>
  );
}
