import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import CustomerNav from "@/components/CustomerNav";

export const metadata: Metadata = {
  title: "نجد باي",
  description: "اشتراكات القهوة في مقاهيك المفضلة",
  manifest: "/customer.webmanifest",
};

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="cust">
      <header className="cust-top">
        <div className="cust-top-in">
          <Link className="cust-brand" href="/"><i>ن</i>نجد باي</Link>
          <ThemeToggle />
        </div>
      </header>
      <div className="cust-main">{children}</div>
      <CustomerNav />
    </div>
  );
}
