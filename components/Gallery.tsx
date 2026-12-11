"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

export interface GalleryItem {
  id: string;
  url: string;
  caption: string | null;
  width: number | null;
  height: number | null;
  /** Untuk galeri gabungan: nama kegiatan, tautan ke entrinya, dan waktunya */
  title?: string;
  href?: string;
  date?: string;
}

/**
 * Galeri foto dengan lightbox.
 * - Klik foto: tampil layar penuh. Tanpa JavaScript, tautan tetap membuka foto aslinya.
 * - Geser (HP) atau panah kiri/kanan (papan ketik) untuk pindah foto; Esc untuk menutup.
 * - Ketuk dua kali atau tombol kaca pembesar untuk memperbesar, lalu geser untuk melihat bagian lain.
 */
export function Gallery({ items, title, album = false }: { items: GalleryItem[]; title: string; album?: boolean }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  const n = items.length;
  const cur = items[index];

  const go = useCallback(
    (d: number) => {
      setZoom(false);
      setIndex((i) => (i + d + n) % n);
    },
    [n]
  );

  const open = (i: number) => {
    setIndex(i);
    setZoom(false);
    dlg.current?.showModal();
  };

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const onKey = (e: KeyboardEvent) => {
      if (!d.open) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    const onClose = () => setZoom(false);
    d.addEventListener("keydown", onKey);
    d.addEventListener("close", onClose);
    return () => {
      d.removeEventListener("keydown", onKey);
      d.removeEventListener("close", onClose);
    };
  }, [go]);

  // Saat diperbesar, mulai dari tengah foto
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    if (zoom) {
      requestAnimationFrame(() => {
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
        el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
      });
    } else {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    }
  }, [zoom, index]);

  // Muat foto sebelah lebih dulu agar perpindahan terasa cepat
  useEffect(() => {
    if (n < 2) return;
    for (const d of [1, -1]) {
      const img = new window.Image();
      img.src = items[(index + d + n) % n].url;
    }
  }, [index, items, n]);

  if (!n) return null;

  return (
    <>
      <div className={album ? "gallery gallery-album" : "gallery"}>
        {items.map((m, i) => (
          <figure key={m.id}>
            <a
              href={m.url}
              target="_blank"
              rel="noopener"
              onClick={(e) => {
                e.preventDefault();
                open(i);
              }}
              aria-label={`Perbesar foto ${i + 1} dari ${n}${m.caption ? `: ${m.caption}` : ""}`}
            >
              {/* Thumbnail diperkecil oleh optimasi gambar Next.js; foto ukuran penuh hanya dimuat di lightbox */}
              <Image src={m.url} alt={m.caption ?? ""} fill sizes={album ? "(max-width: 600px) 50vw, 240px" : "(max-width: 600px) 100vw, 320px"} />
            </a>
            {album ? (
              <figcaption>
                <span className="ga-title">{m.caption || m.title}</span>
                {m.date && <span className="ga-date">{m.date}</span>}
              </figcaption>
            ) : (
              m.caption && <figcaption>{m.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>

      <dialog
        ref={dlg}
        className="lightbox"
        aria-label={`Foto ${title}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) dlg.current?.close();
        }}
      >
        <div className="lb-bar">
          <span className="lb-count" aria-live="polite">
            {index + 1} / {n}
          </span>
          <div className="lb-actions">
            <button type="button" className="lb-btn" onClick={() => setZoom((z) => !z)} aria-pressed={zoom} aria-label={zoom ? "Perkecil" : "Perbesar"}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M15.5 15.5 21 21M7.5 10.5h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                {!zoom && <path d="M10.5 7.5v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
              </svg>
            </button>
            <a className="lb-btn" href={cur?.url} target="_blank" rel="noopener" aria-label="Buka foto asli di tab baru">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <button type="button" className="lb-btn" onClick={() => dlg.current?.close()} aria-label="Tutup" autoFocus>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <div
          ref={stage}
          className={`lb-stage${zoom ? " is-zoom" : ""}`}
          onPointerDown={(e) => {
            startX.current = e.clientX;
          }}
          onPointerUp={(e) => {
            const s = startX.current;
            startX.current = null;
            if (zoom || s === null || e.pointerType === "mouse") return;
            const dx = e.clientX - s;
            if (Math.abs(dx) > 50) {
              swiped.current = true;
              go(dx < 0 ? 1 : -1);
            }
          }}
          onDoubleClick={() => setZoom((z) => !z)}
          onClick={(e) => {
            if (swiped.current) {
              swiped.current = false;
              return;
            }
            if (e.target === e.currentTarget && !zoom) dlg.current?.close();
          }}
        >
          {cur && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={cur.id} src={cur.url} alt={cur.caption ?? `Foto ${index + 1}`} draggable={false} />
          )}
        </div>

        {n > 1 && (
          <>
            <button type="button" className="lb-nav lb-prev" onClick={() => go(-1)} aria-label="Foto sebelumnya">
              <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="lb-nav lb-next" onClick={() => go(1)} aria-label="Foto berikutnya">
              <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}

        <div className="lb-caption">
          <p>{cur?.caption || (album ? cur?.title : null) || " "}</p>
          {album && cur?.href && (
            <p className="lb-meta">
              {[cur.caption ? cur.title : null, cur.date].filter(Boolean).join(" · ")}{" "}
              <a href={cur.href}>Lihat kegiatan</a>
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
