import type { Entry } from "./types";

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function part(date: string, precision: Entry["date_precision"]) {
  const [y, m, d] = date.split("-").map(Number);
  if (precision === "year") return `${y}`;
  if (precision === "month") return `${BULAN[m - 1]} ${y}`;
  return `${d} ${BULAN[m - 1]} ${y}`;
}

/** Rentang tanggal yang mengikuti ketelitian data, mis. "2017–2020", "Maret–Desember 2019". */
export function formatRange(e: Pick<Entry, "start_date" | "end_date" | "date_precision" | "is_current">): string {
  const { start_date: s, end_date: en, date_precision: p, is_current } = e;
  if (!s) return is_current ? "Sekarang" : "";
  const a = part(s, p);
  if (is_current && !en) return `${a}–sekarang`;
  if (!en || en === s) return a;
  const b = part(en, p);
  if (a === b) return a;
  const [ys, ms] = s.split("-");
  const [ye, me] = en.split("-");
  if (p === "month" && ys === ye) return `${BULAN[+ms - 1]}–${b}`;
  if (p === "day" && ys === ye && ms === me) return `${+s.split("-")[2]}–${b}`;
  if (p === "day" && ys === ye) return `${part(s, "day").replace(` ${ys}`, "")} – ${b}`;
  return `${a}–${b}`;
}

export function yearOf(e: Pick<Entry, "start_date">): number | null {
  return e.start_date ? Number(e.start_date.slice(0, 4)) : null;
}

/** Alamat tampil sebuah berkas: "drive:<id>" → /foto/<id> (Google Drive), selain itu Supabase Storage (lama). */
export function storageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith("drive:")) return `/foto/${path.slice(6)}`;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base}/storage/v1/object/public/media/${path}` : null;
}

/** Jadikan alamat relatif menjadi lengkap (untuk data mesin pencari dan pratinjau tautan). */
export function absoluteUrl(u: string | null | undefined): string | undefined {
  if (!u) return undefined;
  return /^https?:\/\//.test(u) ? u : `${siteUrl()}${u}`;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Alamat buka tautan bukti: "drive:<id>" (berkas unggahan) → /bukti/<id>, tautan http(s) apa adanya. */
export function evidenceHref(v: string | null | undefined): string | null {
  if (!v) return null;
  if (v.startsWith("drive:")) return `/bukti/${v.slice(6)}`;
  return /^https?:\/\//.test(v) ? v : null;
}
