import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نجد باي للمقاهي",
  description: "لوحة المقهى: الماسح والمشتركين والباقات",
  manifest: "/cafe.webmanifest",
};

export default function CafeLayout({ children }: { children: React.ReactNode }) {
  return <div className="cafe-app">{children}</div>;
}
