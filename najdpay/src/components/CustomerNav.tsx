"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function CustomerNav() {
  const path = usePathname();
  const mine = path.startsWith("/me");
  return (
    <nav className="cust-nav" aria-label="التنقل">
      <div className="cust-nav-in">
        <Link href="/" aria-current={!mine ? "page" : undefined}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z" /><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" /><path d="M8 3v3M12 3v3" /></svg>
          المقاهي
        </Link>
        <Link href="/me" aria-current={mine ? "page" : undefined}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v1M14 20h1M18 18h3v3" /></svg>
          اشتراكاتي
        </Link>
      </div>
    </nav>
  );
}
