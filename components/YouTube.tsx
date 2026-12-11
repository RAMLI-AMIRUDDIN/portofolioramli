"use client";
import { useState } from "react";

/**
 * Sematan YouTube ringan: hanya gambar mini sampai diklik, lalu pemutar dimuat
 * dari youtube-nocookie.com. Halaman tetap cepat dan tidak memuat pelacak sebelum diputar.
 */
export function YouTube({ id, title, start = 0 }: { id: string; title: string; start?: number }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="yt">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? `&start=${start}` : ""}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button type="button" className="yt-poster" onClick={() => setPlay(true)} aria-label={`Putar video: ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="yt-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30">
              <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
