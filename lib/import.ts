import { KIND_LABEL, KIND_ORDER, type EntryKind } from "./types";

/*
 * Pengurai impor massal. Murni (tanpa akses jaringan/DB) agar bisa dipakai di peramban
 * untuk pratinjau dan diuji terpisah. Hasilnya selalu ditinjau dulu, lalu disimpan sebagai draf.
 */

export interface ImportRow {
  kind: EntryKind;
  title: string;
  institution: string | null;
  category: string | null;
  level: string | null;
  location: string | null;
  start: string | null; // "2019" | "2019-03" | "2019-03-16"
  end: string | null;
  is_current: boolean;
  description: string | null;
  publisher: string | null;
  isbn: string | null;
  url: string | null;
  tags: string[];
  notes: string[]; // catatan untuk peninjau, mis. "tanggal tidak terbaca"
}

export const IMPORT_MAX = 300;

/* ---------- jenis ---------- */
const KIND_WORDS: [RegExp, EntryKind][] = [
  [/pendidikan|sekolah|kuliah|akademik/i, "pendidikan"],
  [/pengalaman|pekerjaan|jabatan|karier|karir|riwayat kerja|tugas tambahan/i, "pengalaman"],
  [/organisasi|keanggotaan|komunitas/i, "organisasi"],
  [/pembicara|narasumber|pemateri|fasilitator|instruktur|moderator/i, "pembicara"],
  [/publikasi|karya tulis|buku|jurnal|artikel|tulisan|antologi/i, "publikasi"],
  [/paten|hak cipta|\bhki\b|\bhaki\b|kekayaan intelektual|desain industri/i, "paten"],
  [/sertifika/i, "sertifikasi"],
  [/penghargaan|prestasi|juara|lomba/i, "penghargaan"],
  [/praktik baik|best practice/i, "praktik_baik"],
  [/liputan|berita|wawancara|podcast|siaran|media massa/i, "media"],
  [/karya digital|aplikasi|media pembelajaran|video|digital/i, "karya_digital"],
  [/keahlian|keterampilan|kemampuan|skill/i, "keahlian"],
  [/testimoni/i, "testimoni"],
  [/kegiatan|pelatihan|workshop|seminar|diklat|bimtek|webinar|peserta/i, "kegiatan"],
];

export function guessKind(v: string | null | undefined): EntryKind | null {
  if (!v) return null;
  const t = v.trim().toLowerCase().replace(/\s+/g, " ");
  if ((KIND_ORDER as string[]).includes(t.replace(/ /g, "_"))) return t.replace(/ /g, "_") as EntryKind;
  for (const k of KIND_ORDER) if (KIND_LABEL[k].toLowerCase() === t) return k;
  for (const [re, k] of KIND_WORDS) if (re.test(t)) return k;
  return null;
}

/* ---------- tanggal ---------- */
const BULAN: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, pebruari: 2, february: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, ags: 8, agus: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, nopember: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12,
};
const pad = (n: number) => String(n).padStart(2, "0");
const MONTH_RE = Object.keys(BULAN).sort((a, b) => b.length - a.length).join("|");

/** Ubah satu tanggal bebas ("Maret 2019", "16/03/2019", "2019-3") menjadi "YYYY[-MM[-DD]]". */
export function normDate(v: string | null | undefined): string | null {
  if (!v) return null;
  const t = v.trim().toLowerCase().replace(/\.$/, "");
  if (!t) return null;
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d{4})$/))) return m[1];
  if ((m = t.match(/^(\d{4})[-/.](\d{1,2})$/)) && +m[2] >= 1 && +m[2] <= 12) return `${m[1]}-${pad(+m[2])}`;
  if ((m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  if ((m = t.match(/^(\d{1,2})[-/.](\d{4})$/)) && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${pad(+m[1])}`;
  if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  if ((m = t.match(new RegExp(`^(?:(\\d{1,2})\\s+)?(${MONTH_RE})\\.?\\s+(\\d{4})$`)))) {
    const mo = BULAN[m[2]];
    return m[1] ? `${m[3]}-${pad(mo)}-${pad(+m[1])}` : `${m[3]}-${pad(mo)}`;
  }
  return null;
}

const CURRENT_RE = /^(sekarang|kini|saat ini|sampai sekarang|sd sekarang|s\.d\. sekarang|present|now|-)$/i;

/** Cari rentang tanggal di dalam teks. Mengembalikan rentang dan teks tanpa rentang itu. */
export function extractRange(text: string): { start: string | null; end: string | null; is_current: boolean; rest: string } {
  const D = `(?:\\d{1,2}\\s+)?(?:(?:${MONTH_RE})\\.?\\s+)?\\d{4}|\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{4}|\\d{4}-\\d{2}(?:-\\d{2})?|\\d{1,2}[/.]\\d{4}`;
  const SEP = `\\s*(?:–|—|-|s\\.?\\s?d\\.?|sampai|hingga|to)\\s*`;
  const NOW = `sekarang|kini|saat ini|present|now`;
  // Bulan tanpa tahun di awal rentang, mis. "Maret–Desember 2019"
  const re = new RegExp(`\\(?\\b((?:${D})|(?:${MONTH_RE}))(?:${SEP}(${D}|${NOW}))?\\b\\)?`, "gi");
  for (const m of text.matchAll(re)) {
    let a = m[1];
    const b = m[2] ?? null;
    const isNow = !!b && new RegExp(`^(${NOW})$`, "i").test(b);
    const endN = b && !isNow ? normDate(b) : null;
    if (/^[a-z.]+$/i.test(a)) {
      if (!endN) continue; // nama bulan lepas tanpa tahun: bukan tanggal
      a = `${a} ${endN.slice(0, 4)}`;
    }
    const startN = normDate(a);
    if (!startN) continue;
    const rest = (text.slice(0, m.index) + " " + text.slice(m.index! + m[0].length))
      .replace(/\(\s*\)/g, "")
      .replace(/\s*[|,;:–—-]\s*$/, "")
      .replace(/^\s*[|,;:–—-]\s*/, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    return { start: startN, end: endN, is_current: isNow, rest };
  }
  return { start: null, end: null, is_current: false, rest: text.trim() };
}

/* ---------- tabel (CSV / tempel dari Excel) ---------- */
const HEADER_ALIASES: Record<string, keyof ImportRow | "jenis" | "tahun"> = {
  jenis: "jenis", kind: "jenis", tipe: "jenis", kelompok: "jenis",
  judul: "title", nama: "title", title: "title", uraian: "title", kegiatan: "title", jabatan: "title",
  lembaga: "institution", instansi: "institution", institusi: "institution", penyelenggara: "institution", sekolah: "institution", tempat: "institution",
  kategori: "category", category: "category",
  tingkat: "level", level: "level",
  lokasi: "location", kota: "location",
  mulai: "start", "tanggal mulai": "start", dari: "start", start: "start", tanggal: "start",
  selesai: "end", "tanggal selesai": "end", sampai: "end", end: "end",
  tahun: "tahun", periode: "tahun", waktu: "tahun",
  berlangsung: "is_current", "masih berlangsung": "is_current", aktif: "is_current",
  deskripsi: "description", keterangan: "description", description: "description",
  penerbit: "publisher", publisher: "publisher",
  isbn: "isbn",
  tautan: "url", url: "url", link: "url",
  tag: "tags", tags: "tags", label: "tags",
};

function splitLine(line: string, d: string): string[] {
  if (d === "\t") return line.split("\t");
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === d) out.push(cur), (cur = "");
    else cur += c;
  }
  out.push(cur);
  return out;
}

/** Gabungkan baris CSV yang terpotong karena ada baris baru di dalam tanda kutip. */
function csvLines(text: string): string[] {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let buf = "";
  for (const l of raw) {
    buf = buf ? `${buf}\n${l}` : l;
    if ((buf.match(/"/g)?.length ?? 0) % 2 === 0) out.push(buf), (buf = "");
  }
  if (buf) out.push(buf);
  return out.filter((l) => l.trim());
}

export function looksLikeTable(text: string): boolean {
  const first = text.trim().split(/\r?\n/)[0] ?? "";
  const cells = first.split(/\t|;|,/).map((c) => c.trim().toLowerCase());
  return cells.filter((c) => c in HEADER_ALIASES).length >= 2;
}

const yes = (v: string) => /^(ya|y|yes|true|1|v|✓|x|aktif|sekarang)$/i.test(v.trim());

export function parseTable(text: string, fallbackKind: EntryKind): ImportRow[] {
  const lines = csvLines(text);
  if (lines.length < 2) return [];
  const head = lines[0];
  const d = head.includes("\t") ? "\t" : (head.match(/;/g)?.length ?? 0) > (head.match(/,/g)?.length ?? 0) ? ";" : ",";
  const cols = splitLine(head, d).map((c) => HEADER_ALIASES[c.trim().toLowerCase()] ?? null);
  const rows: ImportRow[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitLine(line, d).map((c) => c.trim());
    if (!cells.some(Boolean)) continue;
    const get = (k: string) => {
      const i = cols.indexOf(k as never);
      return i >= 0 && cells[i] ? cells[i] : null;
    };
    const notes: string[] = [];
    const kindRaw = get("jenis");
    const kind = guessKind(kindRaw) ?? fallbackKind;
    if (kindRaw && !guessKind(kindRaw)) notes.push(`Jenis “${kindRaw}” tidak dikenal, dipakai ${KIND_LABEL[fallbackKind]}`);
    let start = normDate(get("start"));
    let end = normDate(get("end"));
    let is_current = yes(get("is_current") ?? "");
    const tahun = get("tahun");
    if (tahun && !start) {
      const r = extractRange(tahun);
      start = r.start;
      end = end ?? r.end;
      is_current = is_current || r.is_current;
      if (!start) notes.push("Tanggal tidak terbaca, periksa lagi");
    }
    const endRaw = get("end");
    if (endRaw && CURRENT_RE.test(endRaw)) is_current = true;
    if ((get("start") && !start) || (endRaw && !end && !CURRENT_RE.test(endRaw))) notes.push("Tanggal tidak terbaca, periksa lagi");
    rows.push(
      finish({
        kind,
        title: get("title") ?? "",
        institution: get("institution"),
        category: get("category"),
        level: get("level"),
        location: get("location"),
        start,
        end,
        is_current,
        description: get("description"),
        publisher: get("publisher"),
        isbn: get("isbn"),
        url: get("url"),
        tags: (get("tags") ?? "").split(/[,;]/).map((t) => t.trim().toLowerCase()).filter(Boolean),
        notes,
      })
    );
  }
  return rows;
}

/* ---------- teks CV bebas ---------- */
const BULLET = /^\s*(?:[-–•·*▪●◦]|\d{1,3}[.)]|[a-z][.)]|[ivxlc]+[.)])\s+/i;
const ISBN_RE = /\bISBN[:\s]*([\d-]{10,17}[\dxX])/i;

function isHeader(line: string): EntryKind | null {
  const t = line.replace(BULLET, "").replace(/[:：]$/, "").trim();
  if (t.length > 45 || /\d{4}|[,;|]/.test(t)) return null;
  const words = t.split(/\s+/).length;
  const strong = /[:：]\s*$/.test(line) || (t === t.toUpperCase() && /[A-Z]/.test(t)) || /^(riwayat|daftar|data)\s/i.test(t);
  if (words > 6 || (!strong && words > 3)) return null;
  return guessKind(t.replace(/^(riwayat|daftar|data)\s+/i, ""));
}

export function parseCvText(text: string, fallbackKind: EntryKind): ImportRow[] {
  const rows: ImportRow[] = [];
  let kind: EntryKind | null = null;
  for (const rawLine of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const h = isHeader(line);
    if (h) {
      kind = h;
      continue;
    }
    const body = line.replace(BULLET, "").trim();
    if (body.length < 3) continue;
    let k = kind ?? fallbackKind;
    // Baris bertahun di bagian Keahlian biasanya bukan keahlian (mis. "Juara 1 ... 2022")
    if (k === "keahlian" && /\b(19|20)\d{2}\b/.test(body)) k = guessKind(body) ?? fallbackKind;
    if (k === "keahlian") {
      for (const sk of body.split(/\s*[,;]\s*/).filter(Boolean))
        rows.push(finish(blank(k, sk, kind ? [] : ["Bagian tidak dikenali, periksa jenisnya"])));
      continue;
    }
    const notes: string[] = kind ? [] : ["Bagian tidak dikenali, periksa jenisnya"];
    let isbn: string | null = null;
    let src = body;
    const im = src.match(ISBN_RE);
    if (im) {
      isbn = im[1];
      src = src.replace(im[0], " ").replace(/\s*,\s*,/, ",").trim();
    }
    const r = extractRange(src);
    if (!r.start) notes.push("Tanpa tanggal");
    const rest = r.rest.replace(/[\s,;|]+$/, "").trim();
    // Pisahkan judul dan lembaga: " | ", tab, " – ", " di ", atau koma pertama
    let title = rest;
    let inst: string | null = null;
    const parts = rest.split(/\s*(?:\||\t|\s[–—-]\s)\s*/).filter(Boolean);
    if (parts.length >= 2) {
      title = parts[0];
      inst = parts.slice(1).join(", ");
    } else {
      const di = rest.match(/^(.{4,}?)\s+(?:di|pada)\s+(.{3,})$/i);
      const comma = rest.indexOf(", ");
      if (di) (title = di[1]), (inst = di[2]);
      else if (comma > 3) (title = rest.slice(0, comma)), (inst = rest.slice(comma + 2));
    }
    const row = blank(k, title.replace(/[,;:]+$/, "").trim(), notes);
    row.start = r.start;
    row.end = r.end;
    row.is_current = r.is_current;
    row.isbn = isbn;
    if (k === "publikasi") row.publisher = inst;
    else row.institution = inst;
    rows.push(finish(row));
  }
  return rows;
}

function blank(kind: EntryKind, title: string, notes: string[]): ImportRow {
  return { kind, title, institution: null, category: null, level: null, location: null, start: null, end: null, is_current: false, description: null, publisher: null, isbn: null, url: null, tags: [], notes };
}

/** Rapikan baris: samakan ketelitian tanggal, buang yang tidak masuk akal. */
function finish(r: ImportRow): ImportRow {
  r.title = r.title.replace(/\s+/g, " ").trim().slice(0, 400);
  if (!r.title) r.notes.push("Judul kosong");
  if (r.start && r.end) {
    const p = Math.min(r.start.length, r.end.length);
    if (r.start.length !== r.end.length) {
      r.start = r.start.slice(0, p);
      r.end = r.end.slice(0, p);
    }
    if (r.end < r.start) {
      r.notes.push("Tanggal selesai lebih awal dari mulai, tanggal selesai dikosongkan");
      r.end = null;
    }
  }
  if (r.is_current) r.end = null;
  if (r.url && !/^https?:\/\//i.test(r.url)) r.url = null;
  return r;
}

export function parseImport(text: string, fallbackKind: EntryKind): { mode: "tabel" | "teks"; rows: ImportRow[] } {
  if (looksLikeTable(text)) return { mode: "tabel", rows: parseTable(text, fallbackKind).slice(0, IMPORT_MAX) };
  return { mode: "teks", rows: parseCvText(text, fallbackKind).slice(0, IMPORT_MAX) };
}

/** Kunci pembanding untuk mendeteksi entri yang mungkin sudah ada. */
export function titleKey(t: string) {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export const IMPORT_TEMPLATE = [
  "jenis\tjudul\tlembaga\tmulai\tselesai\tberlangsung\tkategori\ttingkat\tdeskripsi",
  "pembicara\tNarasumber Pelatihan Google Workspace\tDinas Pendidikan Kota Makassar\t2024-08-14\t\t\t\tKota\t",
  "pengalaman\tGuru Bimbingan dan Konseling\tSMP Negeri 19 Makassar\t2021\t\tya\t\t\t",
  "publikasi\tJudul Buku Anda\tPenerbit Contoh\t2025\t\t\tBuku\t\t",
].join("\n");
