export type ThemeName = "modern" | "elegan" | "akademik" | "rumah" | "ruang";

export const THEMES: { value: ThemeName; name: string; description: string }[] = [
  { value: "modern", name: "Modern", description: "Terang dan bersih, biru dan kuning, sudut membulat." },
  { value: "elegan", name: "Elegan", description: "Latar gelap, aksen kuning, tegas dan berkelas." },
  { value: "akademik", name: "Akademik", description: "Nuansa kertas, huruf serif, hijau dan biru, tata letak rapi di tengah." },
  { value: "rumah", name: "Rumah", description: "Terinspirasi Rumah Pendidikan: putih bersih, banner biru, kartu datar, huruf Inter." },
  { value: "ruang", name: "Ruang", description: "Terinspirasi Ruang GTK: pita biru di atas, isi tersusun dalam panel putih." },
];

export const THEME_VALUES = THEMES.map((t) => t.value);

/** Gaya tata letak PDF CV. Warna "klasik" dan "modern" mengikuti tema situs. */
export type CvStyle = "klasik" | "modern" | "ats" | "instansi";

export const CV_STYLES: { value: CvStyle; name: string; description: string }[] = [
  { value: "klasik", name: "Klasik", description: "Satu kolom, rapi, warna mengikuti tema situs." },
  { value: "modern", name: "Modern", description: "Dua kolom dengan panel samping berwarna tema." },
  { value: "ats", name: "ATS", description: "Polos tanpa warna dan foto, mudah dibaca sistem rekrutmen." },
  { value: "instansi", name: "Instansi", description: "Format daftar riwayat hidup resmi: tabel bernomor dan tanda tangan." },
];

export function parseCvStyle(v: string | null | undefined): CvStyle {
  return CV_STYLES.some((s) => s.value === v) ? (v as CvStyle) : "klasik";
}

export type EntryKind =
  | "pendidikan"
  | "pengalaman"
  | "organisasi"
  | "pembicara"
  | "publikasi"
  | "sertifikasi"
  | "penghargaan"
  | "kegiatan"
  | "praktik_baik"
  | "karya_digital"
  | "keahlian"
  | "paten"
  | "media"
  | "testimoni";

export type Visibility = "publik" | "dibagikan" | "privat";
export type PubState = "draft" | "published";
export type DatePrecision = "year" | "month" | "day";

export interface Media {
  id: string;
  entry_id: string;
  storage_path: string;
  drive_url: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
  sort_order: number;
  url?: string;
}

export interface Entry {
  id: string;
  kind: EntryKind;
  title: string;
  institution: string | null;
  location: string | null;
  category: string | null;
  level: string | null;
  start_date: string | null;
  end_date: string | null;
  date_precision: DatePrecision;
  is_current: boolean;
  description: string | null;
  publisher: string | null;
  isbn: string | null;
  /** Nomor paten / pencatatan HKI */
  doc_number?: string | null;
  pub_status: "terbit" | "proses" | null;
  url: string | null;
  evidence_url: string | null;
  cover_path: string | null;
  tags: string[];
  featured: boolean;
  visibility: Visibility;
  status: PubState;
  sort_order: number;
  media?: Media[];
  cover_url?: string | null;
}

export interface Profile {
  full_name: string;
  short_name: string;
  headline: string;
  summary: string;
  city: string;
  email_public: string | null;
  photo_path: string | null;
  photo_url?: string | null;
  /** Foto tambahan yang bergulir di beranda */
  photo_extra?: { path: string; jpg: string | null }[];
  /** Semua foto untuk beranda: utama lalu tambahan */
  photo_urls?: string[];
  photo_jpg_path?: string | null;
  links: { label: string; url: string }[];
  sections: string[];
  theme: ThemeName;
}

export interface ProfilePrivate {
  phone: string | null;
  email_other: string | null;
  birth_place: string | null;
  birth_date: string | null;
  address_domicile: string | null;
  address_ktp: string | null;
  notes: string | null;
}

export interface CvVersion {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  tags: string[];
  kinds: EntryKind[];
  is_public: boolean;
  sort_order: number;
}

export const KIND_LABEL: Record<EntryKind, string> = {
  pendidikan: "Pendidikan",
  pengalaman: "Pengalaman",
  organisasi: "Organisasi",
  pembicara: "Pembicara dan narasumber",
  publikasi: "Karya tulis",
  sertifikasi: "Sertifikasi",
  penghargaan: "Penghargaan",
  kegiatan: "Kegiatan",
  praktik_baik: "Praktik baik",
  karya_digital: "Karya digital",
  keahlian: "Keahlian",
  paten: "Paten dan HKI",
  media: "Media dan liputan",
  testimoni: "Testimoni",
};

export const KIND_ORDER: EntryKind[] = [
  "pengalaman",
  "pendidikan",
  "penghargaan",
  "publikasi",
  "paten",
  "pembicara",
  "praktik_baik",
  "karya_digital",
  "kegiatan",
  "sertifikasi",
  "organisasi",
  "keahlian",
  "media",
  "testimoni",
];

/** Jenis yang tidak ikut ke CV maupun garis waktu. */
export const NON_CV_KINDS: EntryKind[] = ["testimoni", "media"];
