import type { EntryKind } from "./types";

/** Isian yang ditampilkan dan labelnya, per jenis entri. Isian yang tidak tercantum disembunyikan. */
export interface KindForm {
  hint: string;
  title: string;
  titlePlaceholder?: string;
  institution?: string;
  institutionPlaceholder?: string;
  category?: { label: string; options: string[] };
  level?: boolean;
  location?: boolean;
  publication?: boolean;
  dates: "range" | "single" | "none";
  currentLabel?: string;
  description?: { label: string; placeholder?: string; template?: string };
  url?: string;
  evidence?: string;
  /** Label isian nomor pendaftaran (paten/HKI) */
  number?: string;
  consent?: boolean;
}

const MSD = "Masalah:\n\nSolusi yang dilakukan:\n\nDampak atau hasil:\n";

export const KIND_FORM: Record<EntryKind, KindForm> = {
  pengalaman: {
    hint: "Jabatan, tugas mengajar, atau tugas tambahan",
    title: "Jabatan atau peran",
    titlePlaceholder: "Guru Kelas V",
    institution: "Instansi atau sekolah",
    institutionPlaceholder: "SD Negeri 22 Rumbia, Kabupaten Jeneponto",
    location: true,
    dates: "range",
    currentLabel: "Masih menjabat sampai sekarang",
    description: { label: "Tugas dan capaian (boleh dikosongkan)" },
    evidence: "Tautan SK di Drive",
  },
  pendidikan: {
    hint: "Sekolah, kuliah, PPG",
    title: "Program atau jenjang",
    titlePlaceholder: "Magister Pendidikan Bimbingan dan Konseling",
    institution: "Kampus atau sekolah",
    institutionPlaceholder: "Universitas Negeri Makassar",
    dates: "range",
    currentLabel: "Masih menempuh studi",
    evidence: "Tautan ijazah di Drive",
  },
  penghargaan: {
    hint: "Juara, penghargaan, apresiasi",
    title: "Nama penghargaan",
    titlePlaceholder: "Juara 1 Lomba Esai Hardiknas Kota Makassar",
    institution: "Penyelenggara atau judul karya",
    level: true,
    dates: "single",
    description: { label: "Cerita singkat (boleh dikosongkan)" },
    evidence: "Tautan sertifikat atau piagam di Drive",
  },
  publikasi: {
    hint: "Buku, jurnal, esai, artikel",
    title: "Judul",
    titlePlaceholder: "Menerobos Pendidikan Indonesia",
    category: { label: "Jenis tulisan", options: ["Buku", "Editor", "Jurnal", "Esai", "Artikel", "Modul"] },
    publication: true,
    dates: "single",
    description: { label: "Sinopsis atau abstrak (boleh dikosongkan)" },
    url: "Tautan baca atau beli",
    evidence: "Tautan halaman ISBN atau berkas di Drive",
  },
  pembicara: {
    hint: "Narasumber, pemateri, trainer",
    title: "Judul materi",
    titlePlaceholder: "Literasi Digital untuk Guru",
    institution: "Nama acara dan penyelenggara",
    institutionPlaceholder: "Workshop MGBK Kota Makassar",
    level: true,
    location: true,
    dates: "single",
    description: { label: "Catatan (boleh dikosongkan)" },
    evidence: "Tautan sertifikat atau surat tugas di Drive",
  },
  praktik_baik: {
    hint: "Praktik baik pembelajaran di kelas",
    title: "Judul praktik baik",
    institution: "Kelas atau sekolah",
    dates: "range",
    description: { label: "Uraian", template: MSD },
    url: "Tautan video atau dokumen",
    evidence: "Tautan bukti di Drive",
  },
  karya_digital: {
    hint: "Aplikasi, media, video, desain",
    title: "Nama karya",
    titlePlaceholder: "SIMBK, aplikasi layanan BK",
    category: { label: "Jenis karya", options: ["Aplikasi", "Media pembelajaran", "Video", "Desain", "Lainnya"] },
    dates: "single",
    description: { label: "Uraian", template: MSD },
    url: "Tautan karya",
  },
  kegiatan: {
    hint: "Pelatihan, seminar, kepanitiaan",
    title: "Nama kegiatan",
    institution: "Penyelenggara",
    level: true,
    location: true,
    dates: "range",
    description: { label: "Peran dan cerita singkat (boleh dikosongkan)" },
    evidence: "Tautan sertifikat di Drive",
  },
  sertifikasi: {
    hint: "Sertifikat keahlian",
    title: "Nama sertifikasi",
    titlePlaceholder: "Google Certified Educator Level 2",
    institution: "Diterbitkan oleh",
    dates: "single",
    evidence: "Tautan sertifikat di Drive",
  },
  organisasi: {
    hint: "Kepengurusan organisasi",
    title: "Jabatan di organisasi",
    titlePlaceholder: "Pengurus",
    institution: "Nama organisasi",
    dates: "range",
    currentLabel: "Masih aktif sampai sekarang",
  },
  keahlian: {
    hint: "Kemampuan dan aplikasi yang dikuasai",
    title: "Keahlian",
    titlePlaceholder: "Excel lanjutan dan VBA",
    category: { label: "Kelompok", options: ["Perkantoran", "Pemrograman", "Kreatif", "Pedagogi", "Bahasa", "Lainnya"] },
    dates: "none",
  },
  paten: {
    hint: "Paten, paten sederhana, hak cipta, desain industri, merek",
    title: "Judul invensi atau ciptaan",
    titlePlaceholder: "Aplikasi Instrumen Pengungkap Gaya Belajar (IPGB)",
    institution: "Pemegang atau instansi pemberi",
    institutionPlaceholder: "DJKI Kementerian Hukum",
    category: { label: "Jenis HKI", options: ["Paten", "Paten sederhana", "Hak cipta", "Desain industri", "Merek", "Lainnya"] },
    number: "Nomor paten atau pencatatan",
    dates: "single",
    description: { label: "Ringkasan invensi atau ciptaan (boleh dikosongkan)" },
    url: "Tautan ke pangkalan data (mis. PDKI)",
    evidence: "Tautan sertifikat di Drive",
  },
  media: {
    hint: "Liputan berita, video YouTube, podcast, wawancara",
    title: "Judul liputan atau video",
    titlePlaceholder: "Guru Makassar Kembangkan Aplikasi Layanan BK",
    institution: "Media atau kanal",
    institutionPlaceholder: "Tribun Timur, YouTube Disdik Makassar",
    category: { label: "Jenis", options: ["Video", "Berita", "Podcast", "Siaran TV/radio", "Wawancara", "Lainnya"] },
    dates: "single",
    description: { label: "Ringkasan (boleh dikosongkan)" },
    url: "Tautan video atau berita",
  },
  testimoni: {
    hint: "Kesan dari rekan atau peserta",
    title: "Nama pemberi testimoni",
    institution: "Jabatan atau lembaga",
    dates: "none",
    description: { label: "Isi testimoni" },
    consent: true,
  },
};
