import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEGAL, UPDATED } from "@/lib/legal";
import LegalLinks from "@/components/LegalLinks";

type Doc = keyof typeof LEGAL;
const isDoc = (d: string): d is Doc => d in LEGAL;

export function generateStaticParams() {
  return Object.keys(LEGAL).map((doc) => ({ doc }));
}

export function generateMetadata({ params }: { params: { doc: string } }): Metadata {
  return { title: isDoc(params.doc) ? `${LEGAL[params.doc].title} · نجد باي` : "نجد باي" };
}

export default function LegalPage({ params }: { params: { doc: string } }) {
  if (!isDoc(params.doc)) notFound();
  const d = LEGAL[params.doc];
  return (
    <main className="page narrow legal">
      <h1 style={{ fontSize: "1.4rem" }}>{d.title}</h1>
      <p className="muted small">آخر تحديث: {UPDATED}</p>
      {d.sections.map((s) => (
        <section key={s.h} className="card" style={{ marginTop: 12 }}>
          <h2 style={{ fontSize: "1.02rem", marginBottom: 8 }}>{s.h}</h2>
          <ul>{s.p.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      ))}
      <LegalLinks />
    </main>
  );
}
