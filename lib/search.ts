import { formatRange } from "./format";
import { KIND_LABEL, type Entry } from "./types";

/** Huruf kecil tanpa tanda diakritik, untuk pencocokan longgar. */
export function norm(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Cari entri berdasarkan kata kunci. Semua kata harus cocok di salah satu kolom;
 * kecocokan di judul diberi bobot lebih tinggi.
 */
export function searchEntries(entries: Entry[], q: string, limit = 60): Entry[] {
  const words = norm(q).split(/\s+/).filter((w) => w.length >= 2).slice(0, 8);
  if (!words.length) return [];
  const scored: { e: Entry; score: number }[] = [];
  for (const e of entries) {
    const title = norm(e.title);
    const meta = norm(
      [e.institution, e.publisher, e.category, e.level, e.location, e.isbn, KIND_LABEL[e.kind], formatRange(e), ...(e.tags ?? [])].filter(Boolean).join(" ")
    );
    const desc = norm(e.description ?? "");
    let score = 0;
    let all = true;
    for (const w of words) {
      const inTitle = title.includes(w);
      const inMeta = meta.includes(w);
      const inDesc = desc.includes(w);
      if (!inTitle && !inMeta && !inDesc) {
        all = false;
        break;
      }
      score += (inTitle ? 5 : 0) + (inMeta ? 2 : 0) + (inDesc ? 1 : 0);
      if (title.startsWith(w)) score += 2;
    }
    if (all) scored.push({ e, score: score + (e.featured ? 1 : 0) });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.e);
}

/** Potongan deskripsi di sekitar kata pertama yang cocok. */
export function snippet(text: string | null, q: string, len = 160): string | null {
  if (!text) return null;
  const words = norm(q).split(/\s+/).filter((w) => w.length >= 2);
  const t = norm(text);
  const at = Math.min(...words.map((w) => t.indexOf(w)).filter((i) => i >= 0), Infinity);
  if (!Number.isFinite(at)) return text.length > len ? `${text.slice(0, len).trim()}…` : text;
  const start = Math.max(0, at - 50);
  const out = text.slice(start, start + len).trim();
  return `${start > 0 ? "…" : ""}${out}${start + len < text.length ? "…" : ""}`;
}
