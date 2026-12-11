"use client";
import { useEffect, useState } from "react";

/**
 * Foto profil di beranda. Bila ada lebih dari satu foto, bergantian dengan efek pudar
 * setiap `interval` ms; berhenti saat dihover/difokus, bisa dijeda, dan diam bila
 * pengguna memilih "kurangi gerakan".
 */
export function HeroPhotos({ urls, alt, interval = 5000 }: { urls: string[]; alt: string; interval?: number }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = urls.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (n < 2 || !playing || hover || reduced) return;
    const id = window.setInterval(() => !document.hidden && setI((v) => (v + 1) % n), interval);
    return () => window.clearInterval(id);
  }, [n, playing, hover, reduced, interval]);

  return (
    <div className="hero-photos" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      {urls.map((u, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={u}
          src={u}
          alt={k === i ? alt : ""}
          aria-hidden={k === i ? undefined : true}
          className={k === i ? "is-on" : undefined}
          loading={k === 0 ? "eager" : "lazy"}
          fetchPriority={k === 0 ? "high" : "low"}
        />
      ))}
      {n > 1 && (
        <div className="hero-photo-ctrl">
          {urls.map((u, k) => (
            <button key={u} type="button" className="hero-dot" aria-label={`Tampilkan foto ${k + 1} dari ${n}`} aria-current={k === i || undefined} onClick={() => setI(k)} />
          ))}
          {!reduced && (
            <button type="button" className="hero-pause" onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Jeda foto bergulir" : "Putar foto bergulir"} title={playing ? "Jeda" : "Putar"}>
              {playing ? (
                <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                  <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                  <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                </svg>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
