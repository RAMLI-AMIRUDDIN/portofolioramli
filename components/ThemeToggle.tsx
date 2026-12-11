"use client";
import { useEffect, useState } from "react";

type Mode = "auto" | "terang" | "gelap";
const KEY = "mode-warna";
const NEXT: Record<Mode, Mode> = { auto: "terang", terang: "gelap", gelap: "auto" };
const NAME: Record<Mode, string> = { auto: "otomatis (ikut perangkat)", terang: "terang", gelap: "gelap" };

/** Terapkan pilihan ke <html data-theme>. Skrip di app/layout.tsx melakukan hal yang sama sebelum halaman tampil. */
function apply(m: Mode) {
  const el = document.documentElement;
  if (m === "terang") el.dataset.theme = "light";
  else if (m === "gelap") el.dataset.theme = "dark";
  else delete el.dataset.theme;
}

/** Tombol mode warna: otomatis → terang → gelap. Hanya tampil di tema yang punya versi gelap. */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY);
      if (v === "terang" || v === "gelap") setMode(v);
    } catch {}
  }, []);
  const choose = () => {
    const n = NEXT[mode];
    setMode(n);
    apply(n);
    try {
      if (n === "auto") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, n);
    } catch {}
  };
  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      data-mode={mode}
      onClick={choose}
      aria-label={`Mode warna: ${NAME[mode]}. Ketuk untuk ganti ke ${NAME[NEXT[mode]]}.`}
      title={`Mode warna: ${NAME[mode]}`}
    >
      <svg className="ico ico-auto" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
      </svg>
      <svg className="ico ico-terang" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <svg className="ico ico-gelap" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
