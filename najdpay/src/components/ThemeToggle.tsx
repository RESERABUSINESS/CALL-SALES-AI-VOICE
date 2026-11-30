"use client";
// يبدّل بين تلقائي (حسب الجهاز) وفاتح وليلي، ويحفظ الاختيار في كوكي عشان الصفحة تطلع صح من أول تحميل.
import { useEffect, useState } from "react";

type Mode = "system" | "light" | "dark";
const NEXT: Record<Mode, Mode> = { system: "dark", dark: "light", light: "system" };
const LABEL: Record<Mode, string> = { system: "تلقائي", dark: "ليلي", light: "فاتح" };

function Icon({ mode }: { mode: Mode }) {
  if (mode === "dark")
    return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" /></svg>;
  if (mode === "light")
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18V3z" fill="currentColor" /><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("system");

  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    setMode(t === "light" || t === "dark" ? t : "system");
  }, []);

  function cycle() {
    const next = NEXT[mode];
    setMode(next);
    const root = document.documentElement;
    if (next === "system") {
      delete root.dataset.theme;
      document.cookie = "np_theme=; path=/; max-age=0; samesite=lax";
    } else {
      root.dataset.theme = next;
      document.cookie = `np_theme=${next}; path=/; max-age=31536000; samesite=lax`;
    }
  }

  return (
    <button type="button" className="theme-btn" onClick={cycle} aria-label={`الوضع: ${LABEL[mode]}. اضغط للتبديل`} title={`الوضع: ${LABEL[mode]}`}>
      <Icon mode={mode} />
      <span>{LABEL[mode]}</span>
    </button>
  );
}
