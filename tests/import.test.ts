// Tes unit pengurai impor massal (lib/import.ts). Jalankan: npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { extractRange, guessKind, normDate, parseCvText, parseImport, parseTable } from "../lib/import";

test("normDate mengenali format tanggal Indonesia", () => {
  assert.equal(normDate("2019"), "2019");
  assert.equal(normDate("Maret 2019"), "2019-03");
  assert.equal(normDate("16 Maret 2019"), "2019-03-16");
  assert.equal(normDate("16/03/2019"), "2019-03-16");
  assert.equal(normDate("03/2019"), "2019-03");
  assert.equal(normDate("2019-3"), "2019-03");
  assert.equal(normDate("Agt 2020"), "2020-08");
  assert.equal(normDate("13/2020"), null);
  assert.equal(normDate("bukan tanggal"), null);
});

test("extractRange memisahkan rentang dari teks", () => {
  assert.deepEqual(extractRange("Guru BK, SMPN 19, 2021 - sekarang"), { start: "2021", end: null, is_current: true, rest: "Guru BK, SMPN 19" });
  const r = extractRange("Fasilitator Bimtek, Maret–Desember 2024");
  assert.equal(r.start, "2024-03");
  assert.equal(r.end, "2024-12");
  assert.equal(extractRange("Tanpa tanggal sama sekali").start, null);
  // nama bulan lepas tanpa tahun bukan tanggal; tanggal sesudahnya tetap ditemukan
  assert.equal(extractRange("Rapat Mei bersama guru 2020").start, "2020");
});

test("guessKind memetakan judul bagian ke jenis entri", () => {
  assert.equal(guessKind("RIWAYAT PENDIDIKAN"), "pendidikan");
  assert.equal(guessKind("Narasumber"), "pembicara");
  assert.equal(guessKind("Karya Tulis"), "publikasi");
  assert.equal(guessKind("Prestasi"), "penghargaan");
  assert.equal(guessKind("Liputan media"), "media");
  assert.equal(guessKind("media pembelajaran"), "karya_digital");
  assert.equal(guessKind("tidak dikenal"), null);
});

test("parseCvText membaca bagian, rentang, lembaga, dan ISBN", () => {
  const rows = parseCvText(
    `PENDIDIKAN
1. S2 Bimbingan dan Konseling, Universitas Negeri Makassar (2017 – 2020)
Karya Tulis
Psikologi Pendidikan, Penerbit Contoh, ISBN 978-623-1234-56-7, 2025
Keahlian
Excel VBA, Desain grafis; Videografi
Juara 1 Lomba Esai Hardiknas 2022`,
    "kegiatan"
  );
  assert.equal(rows[0].kind, "pendidikan");
  assert.equal(rows[0].title, "S2 Bimbingan dan Konseling");
  assert.equal(rows[0].institution, "Universitas Negeri Makassar");
  assert.deepEqual([rows[0].start, rows[0].end], ["2017", "2020"]);
  assert.equal(rows[1].kind, "publikasi");
  assert.equal(rows[1].publisher, "Penerbit Contoh");
  assert.equal(rows[1].isbn, "978-623-1234-56-7");
  assert.equal(rows[1].start, "2025");
  assert.deepEqual(rows.slice(2, 5).map((r) => r.title), ["Excel VBA", "Desain grafis", "Videografi"]);
  assert.equal(rows[5].kind, "penghargaan");
});

test("parseTable membaca tabel tab (tempel dari Excel) dan CSV titik koma", () => {
  const tab = parseTable("Jenis\tJudul\tInstansi\tTahun\npembicara\tNarasumber IHT\tSMPN 28\t2024\nPrestasi\tJuara 2\tDisdik\tAgustus 2023 - Sekarang", "kegiatan");
  assert.equal(tab.length, 2);
  assert.equal(tab[1].kind, "penghargaan");
  assert.equal(tab[1].start, "2023-08");
  assert.equal(tab[1].is_current, true);
  const csv = parseImport('jenis;judul;lembaga;mulai;selesai\norganisasi;"Ketua, Pengurus";ABKIN;01/2019;sekarang', "kegiatan");
  assert.equal(csv.mode, "tabel");
  assert.equal(csv.rows[0].title, "Ketua, Pengurus");
  assert.equal(csv.rows[0].is_current, true);
});

test("tanggal selesai sebelum mulai dikosongkan dengan catatan", () => {
  const [r] = parseTable("judul\tmulai\tselesai\nX\t2020\t2018", "kegiatan");
  assert.equal(r.end, null);
  assert.ok(r.notes.some((n) => n.includes("lebih awal")));
});
