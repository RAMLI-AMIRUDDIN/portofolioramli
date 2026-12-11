"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Slider yang bergeser sendiri (buku, karya tulis).
 * - Bergeser satu item tiap `interval` ms, kembali ke awal setelah item terakhir.
 * - Berhenti sementara saat disentuh, dihover, atau mendapat fokus, saat tidak terlihat di layar,
 *   dan saat tab tidak aktif. Tombol jeda menghentikannya sepenuhnya (WCAG 2.2.2).
 * - Tidak bergeser sendiri bila pengguna memilih "kurangi gerakan".
 * Anak-anaknya harus berisi satu elemen yang bisa digulir ke samping (`.shelf` atau `.slide-track`).
 */
export function AutoSlider({ children, label, interval = 3500 }: { children: ReactNode; label: string; interval?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [overflow, setOverflow] = useState(false);
  const [reduced, setReduced] = useState(false);
  const hold = useRef(0); // jeda sementara sampai waktu ini (ms)
  const hovered = useRef(false);
  const visible = useRef(false);

  const track = () => root.current?.querySelector<HTMLElement>(".shelf, .slide-track") ?? null;

  const step = (t: HTMLElement) => {
    const items = t.children;
    if (items.length > 1) return (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft;
    return t.clientWidth * 0.8;
  };

  const go = useCallback((dir: 1 | -1) => {
    const t = track();
    if (!t) return;
    const max = t.scrollWidth - t.clientWidth;
    const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (dir > 0 && t.scrollLeft >= max - 4) t.scrollTo({ left: 0, behavior });
    else if (dir < 0 && t.scrollLeft <= 4) t.scrollTo({ left: max, behavior });
    else t.scrollBy({ left: dir * step(t), behavior });
  }, []);

  // Apakah perlu slider (isi lebih lebar dari layar)?
  useEffect(() => {
    const t = track();
    if (!t) return;
    const check = () => setOverflow(t.scrollWidth > t.clientWidth + 8);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(t);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onMq = () => setReduced(mq.matches);
    mq.addEventListener("change", onMq);
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(t);
    return () => {
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // Putaran otomatis
  useEffect(() => {
    if (!playing || !overflow || reduced) return;
    const id = window.setInterval(() => {
      const el = root.current;
      if (!el || document.hidden || !visible.current || hovered.current || Date.now() < hold.current) return;
      if (el.contains(document.activeElement)) return;
      go(1);
    }, interval);
    return () => window.clearInterval(id);
  }, [playing, overflow, reduced, interval, go]);

  const auto = playing && !reduced;
  return (
    <div
      ref={root}
      className="auto-slider"
      role="region"
      aria-roledescription="slider"
      aria-label={label}
      onMouseEnter={() => (hovered.current = true)}
      onMouseLeave={() => (hovered.current = false)}
      onPointerDown={() => (hold.current = Date.now() + 8000)}
      onWheel={() => (hold.current = Date.now() + 8000)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
      }}
    >
      {children}
      {overflow && (
        <div className="slider-controls">
          <button type="button" className="slider-btn" onClick={() => go(-1)} aria-label="Geser ke kiri">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {!reduced && (
            <button
              type="button"
              className="slider-btn"
              onClick={() => setPlaying((v) => !v)}
              aria-pressed={!playing}
              aria-label={auto ? "Jeda geser otomatis" : "Putar geser otomatis"}
              title={auto ? "Jeda geser otomatis" : "Putar geser otomatis"}
            >
              {auto ? (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                </svg>
              )}
            </button>
          )}
          <button type="button" className="slider-btn" onClick={() => go(1)} aria-label="Geser ke kanan">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
