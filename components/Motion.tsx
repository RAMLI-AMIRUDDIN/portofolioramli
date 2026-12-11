"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Unsur yang muncul halus saat digulir ke layar. */
const REVEAL = [
  ".section-head",
  ".highlight",
  ".tl-year",
  ".timeline",
  ".book",
  ".list li",
  ".quote",
  ".chips li",
  ".page-head",
  ".doc",
  ".invite > div",
  ".gallery figure",
  ".facts-box",
  ".filters",
].join(",");

function countUp(el: HTMLElement) {
  const target = Number(el.dataset.count);
  if (!Number.isFinite(target) || target <= 0 || el.dataset.counted) return;
  el.dataset.counted = "1";
  const start = performance.now();
  const dur = 1100;
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = String(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = "0";
  requestAnimationFrame(tick);
}

export function Motion() {
  const path = usePathname();

  // Muncul saat digulir + angka menghitung
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("motion-ready")) return; // pengguna memilih kurangi gerakan
    root.classList.add("motion-live");
    const skin = document.querySelector(".skin");
    if (!skin) return;

    const els = Array.from(skin.querySelectorAll<HTMLElement>(REVEAL)).filter((el) => !el.classList.contains("in"));
    // Jeda bertingkat untuk saudara dalam satu kelompok
    const groups = new Map<Element | null, number>();
    els.forEach((el) => {
      const n = groups.get(el.parentElement) ?? 0;
      el.style.setProperty("--d", `${Math.min(n, 5) * 55}ms`);
      groups.set(el.parentElement, n + 1);
    });

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          if (el.classList.contains("shelf")) {
            // Rak buku geser-samping: semua buku muncul bersama, bertahap
            el.querySelectorAll<HTMLElement>(".book").forEach((b, i) => {
              b.style.setProperty("--d", `${Math.min(i, 8) * 45}ms`);
              b.classList.add("in");
            });
          } else {
            el.classList.add("in");
            el.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
          }
          io.unobserve(el);
        }
      },
      // Mulai sedikit sebelum masuk layar; threshold 0 agar unsur sangat panjang tetap terhitung
      { rootMargin: "0px 0px 12% 0px", threshold: 0 }
    );
    const watchedShelves = new WeakSet<HTMLElement>(); // dicatat per halaman, bukan di DOM
    const observe = (el: HTMLElement) => {
      if (el.classList.contains("book")) {
        const shelf = el.closest<HTMLElement>(".shelf");
        if (shelf && !watchedShelves.has(shelf)) {
          watchedShelves.add(shelf);
          io.observe(shelf);
        }
        return;
      }
      io.observe(el);
    };
    els.forEach(observe);

    // Unsur yang muncul belakangan (hasil saring, ganti versi CV) juga ikut diamati
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          const found = [n, ...Array.from(n.querySelectorAll<HTMLElement>(REVEAL))].filter(
            (el) => el.matches(REVEAL) && !el.classList.contains("in")
          );
          found.forEach((el, i) => {
            el.style.setProperty("--d", `${Math.min(i, 5) * 45}ms`);
            observe(el);
          });
        });
      }
    });
    mo.observe(skin, { childList: true, subtree: true });

    // Angka di hero
    const counters = Array.from(skin.querySelectorAll<HTMLElement>(".hero [data-count]"));
    const t = window.setTimeout(() => counters.forEach(countUp), 350);

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(t);
    };
  }, [path]);

  // Header berbayang saat digulir + garis kemajuan baca
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".skin .site-header");
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        header?.classList.toggle("scrolled", y > 8);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        document.documentElement.style.setProperty("--progress", max > 0 ? String(Math.min(1, y / max)) : "0");
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [path]);

  return null;
}
