import Link from "next/link";

export default function LegalLinks() {
  return (
    <nav className="legal-links small muted" aria-label="الصفحات القانونية">
      <Link href="/legal/terms">الشروط</Link>
      <Link href="/legal/privacy">الخصوصية</Link>
      <Link href="/legal/refund">الاسترداد</Link>
    </nav>
  );
}
