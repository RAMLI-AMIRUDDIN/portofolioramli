"use client";
import { useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { IMPORT_TEMPLATE, parseImport, titleKey, type ImportRow } from "@/lib/import";
import { KIND_LABEL, KIND_ORDER, type EntryKind } from "@/lib/types";

type Item = ImportRow & { on: boolean; dup: boolean };

const SAMPLE = `PENDIDIKAN
S2 Bimbingan dan Konseling, Universitas Negeri Makassar, 2017–2020

PENGALAMAN
Guru BK | SMP Negeri 19 Makassar | 2021–sekarang

NARASUMBER
Pemateri Webinar Literasi Digital, MGMP BK Kota Makassar, 16 Maret 2023`;

function SubmitBtn({ n }: { n: number }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary" type="submit" disabled={pending || !n}>
      {pending ? "Menyimpan…" : `Simpan ${n} entri sebagai draf`}
    </button>
  );
}

export function ImportTool({ existing, action }: { existing: string[]; action: (fd: FormData) => void | Promise<void> }) {
  const [text, setText] = useState("");
  const [fallback, setFallback] = useState<EntryKind>("kegiatan");
  const [items, setItems] = useState<Item[] | null>(null);
  const [mode, setMode] = useState<"tabel" | "teks" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, alertBox] = useState<string | null>(null);
  const known = useMemo(() => new Set(existing.map(titleKey)), [existing]);

  const preview = () => {
    const r = parseImport(text, fallback);
    setMode(r.mode);
    const seen = new Set<string>();
    setItems(
      r.rows.map((row) => {
        const key = titleKey(row.title);
        const dup = known.has(key) || seen.has(key);
        seen.add(key);
        return { ...row, dup, on: !dup && !!row.title };
      })
    );
  };

  const update = (i: number, patch: Partial<Item>) => setItems((list) => list && list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const chosen = (items ?? []).filter((x) => x.on && x.title.trim());
  const payload = JSON.stringify(chosen.map(({ on: _on, dup: _dup, notes: _n, ...r }) => r));

  const readFile = async (f: File | undefined) => {
    if (!f) return;
    alertBox(null);
    if (/\.xls$/i.test(f.name)) {
      alertBox("Format .xls lama belum didukung. Simpan ulang sebagai .xlsx di Excel, atau salin sel tabelnya lalu tempel di kotak ini.");
      return;
    }
    if (/\.xlsx$/i.test(f.name)) {
      try {
        // Dimuat hanya saat dibutuhkan agar halaman tetap ringan
        const { readSheet } = await import("read-excel-file/browser");
        const rows = await readSheet(f);
        const cell = (v: unknown) =>
          v instanceof Date ? v.toISOString().slice(0, 10) : v === null || v === undefined ? "" : String(v).replace(/[\t\r\n]+/g, " ").trim();
        const tsv = rows
          .map((r) => r.map(cell))
          .filter((r) => r.some(Boolean))
          .map((r) => r.join("\t"))
          .join("\n");
        setText(tsv);
        setItems(null);
        alertBox(`Lembar pertama “${f.name}” terbaca: ${Math.max(0, tsv.split("\n").length - 1)} baris data. Periksa, lalu klik Lihat pratinjau.`);
      } catch {
        alertBox("Berkas Excel tidak bisa dibaca. Pastikan formatnya .xlsx, atau salin sel tabelnya lalu tempel di kotak ini.");
      }
      return;
    }
    setText(await f.text());
    setItems(null);
  };
  return (
    <div className="import-tool">
      <section className="form-card" aria-labelledby="h-sumber">
        <h2 id="h-sumber" className="form-card-title">
          1. Tempel isi
        </h2>
        <div className="field">
          <label htmlFor="imp-text">Teks CV atau tabel</label>
          <span className="hint" id="imp-hint">
            Teks CV: beri judul bagian (Pendidikan, Pengalaman, Narasumber, Karya tulis, …), satu kegiatan per baris. Tabel: salin dari Excel beserta baris
            judul kolom (jenis, judul, lembaga, mulai, selesai, …).
          </span>
          <textarea
            id="imp-text"
            aria-describedby="imp-hint"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setItems(null);
            }}
            rows={12}
            placeholder={SAMPLE}
            spellCheck={false}
          />
        </div>
        <div className="import-row">
          <div className="field">
            <label htmlFor="imp-kind">Jenis bila tidak terbaca</label>
            <select id="imp-kind" value={fallback} onChange={(e) => setFallback(e.target.value as EntryKind)}>
              {KIND_ORDER.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="imp-file">Atau pilih berkas Excel (.xlsx), CSV, atau TXT</label>
            <input id="imp-file" ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,.xls,.xlsx" onChange={(e) => readFile(e.target.files?.[0])} />
          </div>
        </div>
        {msg && (
          <p className="notice" role="status">
            {msg}
          </p>
        )}
        <div className="import-row" style={{ alignItems: "center" }}>
          <button type="button" className="btn btn-blue" onClick={preview} disabled={!text.trim()}>
            Lihat pratinjau
          </button>
          <a className="link-btn" href={`data:text/tab-separated-values;charset=utf-8,${encodeURIComponent(IMPORT_TEMPLATE)}`} download="contoh-impor.tsv">
            Unduh contoh tabel
          </a>
        </div>
      </section>

      {items && (
        <section className="form-card" aria-labelledby="h-tinjau" style={{ marginTop: 20 }}>
          <h2 id="h-tinjau" className="form-card-title">
            2. Tinjau ({items.length} baris terbaca sebagai {mode === "tabel" ? "tabel" : "teks CV"})
          </h2>
          {!items.length ? (
            <p className="muted">Tidak ada baris yang terbaca. Periksa contoh di atas.</p>
          ) : (
            <>
              <p className="muted" style={{ fontSize: "0.92rem" }}>
                Ubah jenis, judul, atau tanggal langsung di tabel. Baris yang mungkin sudah ada di portofolio tidak dicentang.
              </p>
              <div className="import-actions">
                <button type="button" className="link-btn" onClick={() => setItems(items.map((x) => ({ ...x, on: !!x.title })))}>
                  Centang semua
                </button>
                <button type="button" className="link-btn" onClick={() => setItems(items.map((x) => ({ ...x, on: false })))}>
                  Kosongkan
                </button>
              </div>
              <div className="import-table-wrap">
                <table className="import-table">
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className="visually-hidden">Impor</span>
                      </th>
                      <th scope="col">Jenis</th>
                      <th scope="col">Judul</th>
                      <th scope="col">Lembaga / penerbit</th>
                      <th scope="col">Mulai</th>
                      <th scope="col">Selesai</th>
                      <th scope="col">Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((x, i) => (
                      <tr key={i} className={x.on ? undefined : "is-off"}>
                        <td>
                          <input type="checkbox" checked={x.on} onChange={(e) => update(i, { on: e.target.checked })} aria-label={`Impor baris ${i + 1}`} />
                        </td>
                        <td>
                          <select value={x.kind} onChange={(e) => update(i, { kind: e.target.value as EntryKind })} aria-label={`Jenis baris ${i + 1}`}>
                            {KIND_ORDER.map((k) => (
                              <option key={k} value={k}>
                                {KIND_LABEL[k]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input value={x.title} onChange={(e) => update(i, { title: e.target.value })} aria-label={`Judul baris ${i + 1}`} />
                        </td>
                        <td>
                          <input
                            value={(x.kind === "publikasi" ? x.publisher : x.institution) ?? ""}
                            onChange={(e) => update(i, x.kind === "publikasi" ? { publisher: e.target.value || null } : { institution: e.target.value || null })}
                            aria-label={`Lembaga baris ${i + 1}`}
                          />
                        </td>
                        <td>
                          <input className="d" value={x.start ?? ""} onChange={(e) => update(i, { start: e.target.value || null })} placeholder="tahun" aria-label={`Mulai baris ${i + 1}`} />
                        </td>
                        <td>
                          {x.is_current ? (
                            <button type="button" className="link-btn" onClick={() => update(i, { is_current: false })} title="Ketuk untuk mengisi tanggal selesai">
                              sekarang
                            </button>
                          ) : (
                            <input className="d" value={x.end ?? ""} onChange={(e) => update(i, { end: e.target.value || null })} placeholder="-" aria-label={`Selesai baris ${i + 1}`} />
                          )}
                        </td>
                        <td className="notes">
                          {x.dup && <span className="b b-draft">Mungkin sudah ada</span>}
                          {x.isbn && <span className="b">ISBN</span>}
                          {x.notes.map((n) => (
                            <span key={n} className="b">
                              {n}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <form action={action} className="import-row" style={{ marginTop: 16, alignItems: "center" }}>
                <input type="hidden" name="rows" value={payload} />
                <SubmitBtn n={chosen.length} />
                <span className="muted" style={{ fontSize: "0.9rem" }}>
                  Tanggal ditulis 2021, 2021-03, atau 2021-03-16.
                </span>
              </form>
            </>
          )}
        </section>
      )}
    </div>
  );
}
