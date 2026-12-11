"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_FORM } from "@/lib/kind-form";
import { KIND_LABEL, KIND_ORDER, type Entry, type EntryKind } from "@/lib/types";

type Precision = "year" | "month" | "day";
type TagOption = { tag: string; name: string };

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR + 2 - 1985 }, (_, i) => String(THIS_YEAR + 1 - i));

/** Ubah tanggal tersimpan (YYYY-MM-DD) menjadi nilai isian sesuai ketelitian. */
function toInput(d: string | null | undefined, p: Precision) {
  if (!d) return "";
  return p === "year" ? d.slice(0, 4) : p === "month" ? d.slice(0, 7) : d.slice(0, 10);
}

/** Sesuaikan nilai saat ketelitian diganti (mis. 2022-05 → 2022, atau 2022 → 2022-01). */
function convert(v: string, to: Precision) {
  if (!v) return "";
  const y = v.slice(0, 4);
  const m = v.length >= 7 ? v.slice(5, 7) : "01";
  const d = v.length >= 10 ? v.slice(8, 10) : "01";
  return to === "year" ? y : to === "month" ? `${y}-${m}` : `${y}-${m}-${d}`;
}

function DateInput({ id, value, precision, onChange }: { id: string; value: string; precision: Precision; onChange: (v: string) => void }) {
  if (precision === "year") {
    return (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Pilih tahun</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      id={id}
      type={precision === "month" ? "month" : "date"}
      value={value}
      placeholder={precision === "month" ? "2022-05" : "2022-05-21"}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function EntryForm({
  entry,
  isNew,
  tagOptions,
  action,
}: {
  entry: Partial<Entry>;
  isNew: boolean;
  tagOptions: TagOption[];
  action: (fd: FormData) => void | Promise<void>;
}) {
  const [kind, setKind] = useState<EntryKind>(entry.kind ?? "kegiatan");
  const cfg = KIND_FORM[kind];
  const [precision, setPrecision] = useState<Precision>((entry.date_precision as Precision) ?? "year");
  const [start, setStart] = useState(toInput(entry.start_date, precision));
  const [end, setEnd] = useState(toInput(entry.end_date, precision));
  const [current, setCurrent] = useState(Boolean(entry.is_current));
  const [showEnd, setShowEnd] = useState(Boolean(entry.end_date));
  const [tags, setTags] = useState<string[]>(entry.tags ?? []);
  const [visibility, setVisibility] = useState(entry.visibility ?? "publik");
  const [publish, setPublish] = useState((entry.status ?? "published") === "published");
  const [desc, setDesc] = useState(entry.description ?? "");
  const [dirty, setDirty] = useState(false);
  const submitting = useRef(false);

  // Peringatan bila meninggalkan halaman sebelum menyimpan
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty && !submitting.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const hasRange = cfg.dates === "range" || (cfg.dates === "single" && showEnd);
  const endValue = cfg.dates === "none" || !hasRange || current ? "" : end;
  const startValue = cfg.dates === "none" ? "" : start;
  const dateError = useMemo(() => {
    if (startValue && endValue && endValue < startValue) return "Tanggal selesai lebih awal dari tanggal mulai.";
    return "";
  }, [startValue, endValue]);

  const changePrecision = (p: Precision) => {
    setPrecision(p);
    setStart((v) => convert(v, p));
    setEnd((v) => convert(v, p));
    setDirty(true);
  };

  const uniqueTags = tagOptions.filter((t, i, a) => a.findIndex((x) => x.tag === t.tag) === i);

  return (
    <form
      action={action}
      className="entry-form"
      onChange={() => setDirty(true)}
      onSubmit={(e) => {
        if (dateError) {
          e.preventDefault();
          return;
        }
        submitting.current = true;
      }}
    >
      {!isNew && <input type="hidden" name="id" value={entry.id} />}
      <input type="hidden" name="start" value={startValue} />
      <input type="hidden" name="end" value={endValue} />
      <input type="hidden" name="tags" value={tags.join(", ")} />
      <input type="hidden" name="status" value={publish ? "published" : "draft"} />
      <input type="hidden" name="visibility" value={visibility} />
      {!cfg.publication && <input type="hidden" name="pub_status" value="" />}

      <section className="form-card">
        <div className="field">
          <label htmlFor="kind">Jenis entri</label>
          <select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value as EntryKind)}>
            {KIND_ORDER.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
          <span className="hint">{cfg.hint}</span>
        </div>

        <div className="field">
          <label htmlFor="title">{cfg.title}</label>
          <input id="title" name="title" required defaultValue={entry.title ?? ""} placeholder={cfg.titlePlaceholder} />
        </div>

        {cfg.category && (
          <div className="field">
            <span className="label">{cfg.category.label}</span>
            <div className="chip-choice">
              {cfg.category.options.map((o) => (
                <label key={o}>
                  <input type="radio" name="category" value={o} defaultChecked={(entry.category ?? cfg.category!.options[0]) === o} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          </div>
        )}
        {!cfg.category && <input type="hidden" name="category" value={entry.category ?? ""} />}

        {cfg.institution && (
          <div className="field">
            <label htmlFor="institution">{cfg.institution}</label>
            <input id="institution" name="institution" defaultValue={entry.institution ?? ""} placeholder={cfg.institutionPlaceholder} />
          </div>
        )}

        {cfg.number && (
          <div className="field">
            <label htmlFor="doc_number">{cfg.number}</label>
            <input id="doc_number" name="doc_number" defaultValue={entry.doc_number ?? ""} maxLength={80} placeholder="IDS000001234 atau EC00202312345" />
          </div>
        )}
        {cfg.publication && (
          <div className="row">
            <div className="field">
              <label htmlFor="publisher">Penerbit atau nama jurnal</label>
              <input id="publisher" name="publisher" defaultValue={entry.publisher ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="isbn">ISBN (bila ada)</label>
              <input id="isbn" name="isbn" defaultValue={entry.isbn ?? ""} inputMode="numeric" placeholder="978-623-…" />
            </div>
          </div>
        )}
        {cfg.publication && (
          <div className="field">
            <span className="label">Status terbit</span>
            <div className="chip-choice">
              {[
                ["terbit", "Sudah terbit"],
                ["proses", "Dalam proses"],
              ].map(([v, l]) => (
                <label key={v}>
                  <input type="radio" name="pub_status" value={v} defaultChecked={(entry.pub_status ?? "terbit") === v} />
                  <span>{l}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {(cfg.level || cfg.location) && (
          <div className="row">
            {cfg.level && (
              <div className="field">
                <label htmlFor="level">Tingkat</label>
                <select id="level" name="level" defaultValue={entry.level ?? ""}>
                  <option value="">Tidak disebutkan</option>
                  {["Sekolah", "Kecamatan", "Kabupaten", "Kota", "Provinsi", "Nasional", "Internasional"].map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </div>
            )}
            {cfg.location && (
              <div className="field">
                <label htmlFor="location">Tempat</label>
                <input id="location" name="location" defaultValue={entry.location ?? ""} placeholder="Makassar" />
              </div>
            )}
          </div>
        )}
      </section>

      {cfg.dates !== "none" && (
        <section className="form-card">
          <h2 className="form-card-title">Waktu</h2>
          <div className="field">
            <span className="label">Yang Anda ingat</span>
            <div className="chip-choice">
              {(
                [
                  ["year", "Tahunnya saja"],
                  ["month", "Bulan dan tahun"],
                  ["day", "Tanggal lengkap"],
                ] as [Precision, string][]
              ).map(([v, l]) => (
                <label key={v}>
                  <input type="radio" name="_precision" checked={precision === v} onChange={() => changePrecision(v)} />
                  <span>{l}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="start-in">{hasRange ? "Mulai" : "Tanggal"}</label>
              <DateInput id="start-in" value={start} precision={precision} onChange={(v) => { setStart(v); setDirty(true); }} />
            </div>
            {hasRange && !current && (
              <div className="field">
                <label htmlFor="end-in">Selesai</label>
                <DateInput id="end-in" value={end} precision={precision} onChange={(v) => { setEnd(v); setDirty(true); }} />
              </div>
            )}
          </div>
          {cfg.currentLabel && (
            <label className="check">
              <input type="checkbox" name="is_current" checked={current} onChange={(e) => setCurrent(e.target.checked)} /> {cfg.currentLabel}
            </label>
          )}
          {cfg.dates === "single" && (
            <button type="button" className="link-btn" onClick={() => setShowEnd((s) => !s)}>
              {showEnd ? "Hanya satu tanggal" : "Berlangsung beberapa hari? Tambah tanggal selesai"}
            </button>
          )}
          {dateError && <p className="notice error">{dateError}</p>}
        </section>
      )}

      {cfg.description && (
        <section className="form-card">
          <div className="field">
            <label htmlFor="description">{cfg.description.label}</label>
            <textarea
              id="description"
              name="description"
              value={desc}
              rows={kind === "praktik_baik" || kind === "karya_digital" ? 9 : 5}
              onChange={(e) => setDesc(e.target.value)}
            />
            {cfg.description.template && !desc.trim() && (
              <button type="button" className="link-btn" onClick={() => setDesc(cfg.description!.template!)}>
                Pakai kerangka Masalah, Solusi, Dampak
              </button>
            )}
          </div>
        </section>
      )}
      {!cfg.description && <input type="hidden" name="description" value={entry.description ?? ""} />}

      {(cfg.url || cfg.evidence) && (
        <section className="form-card">
          <h2 className="form-card-title">Tautan</h2>
          {cfg.evidence && (
            <div className="field">
              <label htmlFor="evidence_url">{cfg.evidence}</label>
              {entry.evidence_url?.startsWith("drive:") ? (
                <>
                  <input type="hidden" name="evidence_url" value={entry.evidence_url} />
                  <span className="hint" id="evidence_url">
                    Berkas bukti sudah diunggah. Ganti atau hapus di bagian “Berkas bukti” di bawah formulir.
                  </span>
                </>
              ) : (
                <>
                  <input id="evidence_url" name="evidence_url" type="url" inputMode="url" defaultValue={entry.evidence_url ?? ""} placeholder="https://drive.google.com/…" />
                  <span className="hint">
                    Tempel tautan (di Drive, atur berbagi ke “Siapa saja yang memiliki link”), atau unggah PDF/foto sertifikat di bagian “Berkas bukti” setelah
                    entri disimpan.
                  </span>
                </>
              )}
            </div>
          )}
          {cfg.url && (
            <div className="field">
              <label htmlFor="url">{cfg.url}</label>
              <input id="url" name="url" type="url" inputMode="url" defaultValue={entry.url ?? ""} placeholder="https://…" />
            </div>
          )}
        </section>
      )}

      <section className="form-card">
        <h2 className="form-card-title">Tampilan</h2>
        <label className="switch">
          <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
          <span className="switch-ui" aria-hidden="true" />
          <span>
            <strong>{publish ? "Terbit" : "Draf"}</strong>
            <small>{publish ? "Tampil sesuai pilihan di bawah." : "Disimpan dulu, belum tampil di mana pun."}</small>
          </span>
        </label>
        {kind !== "testimoni" && kind !== "keahlian" && (
          <label className="switch">
            <input type="checkbox" name="featured" defaultChecked={entry.featured} />
            <span className="switch-ui" aria-hidden="true" />
            <span>
              <strong>Sorotan</strong>
              <small>Tampil besar di bagian Sorotan beranda. Pilih 4–6 yang terbaik.</small>
            </span>
          </label>
        )}
        <div className="field" style={{ marginTop: 6 }}>
          <span className="label">Siapa yang bisa melihat</span>
          <div className="choice-cards">
            {(
              [
                ["publik", "Semua orang", "Tampil di situs dan PDF publik."],
                ["dibagikan", "Lewat CV khusus", "Hanya di CV yang Anda kirim lewat Tautan CV."],
                ["privat", "Hanya saya", "Tersimpan di panel saja."],
              ] as const
            ).map(([v, t, d]) => (
              <label key={v}>
                <input type="radio" name="_visibility" checked={visibility === v} onChange={() => setVisibility(v)} />
                <span>
                  <strong>{t}</strong>
                  <small>{d}</small>
                </span>
              </label>
            ))}
          </div>
        </div>
        {kind !== "testimoni" && uniqueTags.length > 0 && (
          <div className="field">
            <span className="label">Ikut di CV versi</span>
            <div className="chip-choice">
              {uniqueTags.map((t) => (
                <label key={t.tag}>
                  <input
                    type="checkbox"
                    checked={tags.includes(t.tag)}
                    onChange={(e) => setTags((s) => (e.target.checked ? [...s, t.tag] : s.filter((x) => x !== t.tag)))}
                  />
                  <span>{t.name}</span>
                </label>
              ))}
            </div>
            <span className="hint">CV versi Lengkap selalu memuat semua entri.</span>
          </div>
        )}
        {cfg.consent && (
          <label className="check">
            <input type="checkbox" required defaultChecked={!isNew} /> Pemberi testimoni sudah mengizinkan kutipannya ditampilkan
          </label>
        )}
        <details className="more">
          <summary>Pengaturan lain</summary>
          <div className="field">
            <label htmlFor="sort_order">Urutan (angka kecil tampil lebih dulu bila tanggalnya sama)</label>
            <input id="sort_order" name="sort_order" type="number" defaultValue={entry.sort_order ?? 0} style={{ maxWidth: 140 }} />
          </div>
        </details>
      </section>

      <div className="save-bar">
        <Link href="/admin" className="btn btn-ghost">
          Batal
        </Link>
        <span className="save-bar-gap" />
        {isNew && (
          <button className="btn btn-ghost" name="lanjut" value="tambah">
            Simpan & tambah lagi
          </button>
        )}
        <button className="btn btn-blue" name="lanjut" value="lihat">
          {isNew ? "Simpan" : "Simpan perubahan"}
        </button>
      </div>
    </form>
  );
}
