import "server-only";
import QRCode from "qrcode";
import type { Profile, ProfilePrivate } from "./types";

/** Ukuran kartu nama standar (mm) dan versi gambar (px, ±380 dpi). */
export const CARD_MM = { w: 85, h: 55 };
export const CARD_PX = { w: 1275, h: 825 };

export type CardTarget = "beranda" | "cv" | "bagikan";
export const CARD_TARGETS: { value: CardTarget; label: string; path: string }[] = [
  { value: "beranda", label: "Beranda portofolio", path: "" },
  { value: "cv", label: "Halaman riwayat hidup (CV)", path: "/cv" },
  { value: "bagikan", label: "Halaman Bagikan", path: "/bagikan" },
];

export interface CardOptions {
  target: CardTarget;
  phone: boolean;
  fullName: boolean;
}

export function parseCardOptions(sp: URLSearchParams | Record<string, string | undefined>): CardOptions {
  const get = (k: string) => (sp instanceof URLSearchParams ? sp.get(k) : sp[k]) ?? undefined;
  const t = get("tujuan");
  return {
    target: CARD_TARGETS.some((x) => x.value === t) ? (t as CardTarget) : "beranda",
    phone: get("telp") === "1",
    fullName: get("nama") !== "pendek",
  };
}

export function cardQuery(o: CardOptions, extra: Record<string, string> = {}) {
  const sp = new URLSearchParams({ tujuan: o.target, nama: o.fullName ? "lengkap" : "pendek", ...(o.phone ? { telp: "1" } : {}), ...extra });
  return sp.toString();
}

export interface CardData {
  name: string;
  degrees: string;
  headline: string;
  lines: { label: string; value: string }[];
  url: string;
  urlText: string;
  initial: string;
  qr: { size: number; d: string };
}

/** Kode QR sebagai satu path SVG (dipakai oleh PNG dan PDF), dengan zona tenang 2 modul. */
export function qrPath(text: string, quiet = 2) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (qr.modules.get(y, x)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  return { size: n + quiet * 2, d };
}

export function cardData(p: Profile, priv: ProfilePrivate | null, origin: string, o: CardOptions): CardData {
  const i = p.full_name.indexOf(",");
  const base = i === -1 ? p.full_name : p.full_name.slice(0, i);
  const degrees = i === -1 ? "" : p.full_name.slice(i + 1).trim();
  const url = `${origin}${CARD_TARGETS.find((t) => t.value === o.target)!.path}`;
  const urlText = url.replace(/^https?:\/\//, "");
  const lines = [
    p.email_public && { label: "Email", value: p.email_public },
    o.phone && priv?.phone && { label: "Telepon", value: priv.phone },
    p.city && { label: "Kota", value: p.city },
    { label: "Portofolio", value: urlText },
  ].filter(Boolean) as { label: string; value: string }[];
  return {
    name: o.fullName ? base : p.short_name,
    degrees: o.fullName ? degrees : "",
    headline: p.headline,
    lines,
    url,
    urlText,
    initial: (p.short_name || base).trim().charAt(0).toUpperCase(),
    qr: qrPath(url),
  };
}
