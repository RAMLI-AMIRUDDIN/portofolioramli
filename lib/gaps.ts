import type { Entry, EntryKind } from "./types";

/*
 * Pengingat konten yang belum lengkap. Dipakai di dasbor (kartu "Perlu dilengkapi")
 * dan di daftar entri (saringan ?perlu=...), jadi hitungannya selalu sama.
 */

type Row = Pick<Entry, "kind" | "status" | "is_current" | "start_date" | "description" | "evidence_url" | "cover_path" | "category"> & {
  media?: unknown[];
};

export type GapKey = "berlangsung" | "foto" | "sampul" | "bukti" | "cerita";

const PHOTO_KINDS: EntryKind[] = ["pembicara", "kegiatan", "penghargaan", "praktik_baik", "karya_digital"];
const EVIDENCE_KINDS: EntryKind[] = ["pembicara", "penghargaan", "sertifikasi", "paten"];
const STORY_KINDS: EntryKind[] = ["pembicara", "kegiatan", "penghargaan", "praktik_baik", "karya_digital", "publikasi"];

const isBook = (e: Row) => e.kind === "publikasi" && (e.category === "Buku" || e.category === "Editor");

/** "Masih berlangsung" yang dimulai lebih dari 2 tahun lalu (atau tanpa tanggal mulai): mungkin sudah selesai. */
function staleCurrent(e: Row) {
  if (!e.is_current) return false;
  if (!e.start_date) return true;
  const cut = new Date();
  cut.setFullYear(cut.getFullYear() - 2);
  return new Date(e.start_date) < cut;
}

export const GAPS: { key: GapKey; label: string; short: string; hint: string; test: (e: Row) => boolean }[] = [
  {
    key: "berlangsung",
    short: "masih berlangsung >2 th",
    label: "masih bertanda “sedang berlangsung” sejak lebih dari 2 tahun",
    hint: "Isi tanggal selesai bila sudah berakhir.",
    test: staleCurrent,
  },
  {
    key: "sampul",
    short: "buku tanpa sampul",
    label: "buku belum punya foto sampul",
    hint: "Sampul membuat rak buku di beranda lebih hidup.",
    test: (e) => isBook(e) && !e.cover_path,
  },
  {
    key: "foto",
    short: "tanpa foto",
    label: "kegiatan, pembicara, atau penghargaan belum punya foto",
    hint: "Satu foto saja sudah cukup sebagai bukti visual.",
    test: (e) => e.status === "published" && PHOTO_KINDS.includes(e.kind) && !e.media?.length,
  },
  {
    key: "bukti",
    short: "tanpa bukti",
    label: "pembicara, penghargaan, atau sertifikasi belum punya tautan bukti",
    hint: "Tautkan sertifikat, surat tugas, atau berita.",
    test: (e) => e.status === "published" && EVIDENCE_KINDS.includes(e.kind) && !e.evidence_url,
  },
  {
    key: "cerita",
    short: "tanpa deskripsi",
    label: "entri utama belum punya deskripsi",
    hint: "Dua atau tiga kalimat tentang peran dan hasilnya.",
    test: (e) => e.status === "published" && STORY_KINDS.includes(e.kind) && !e.description?.trim(),
  },
];

export function isGapKey(v: string | undefined): v is GapKey {
  return GAPS.some((g) => g.key === v);
}

export function gapOf(key: GapKey) {
  return GAPS.find((g) => g.key === key)!;
}

export function countGaps(entries: Row[]) {
  return GAPS.map((g) => ({ ...g, count: entries.filter(g.test).length }));
}
