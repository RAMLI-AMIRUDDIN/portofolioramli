import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { storageUrl } from "@/lib/format";
import { KIND_LABEL, KIND_ORDER, type Entry, type Media } from "@/lib/types";
import { deleteEntry, deleteMedia, removeCover, saveEntry, updateMedia } from "../../actions";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";

function dateInput(d: string | null, p: Entry["date_precision"]) {
  if (!d) return "";
  return p === "year" ? d.slice(0, 4) : p === "month" ? d.slice(0, 7) : d;
}

export default async function EditEntry({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tersimpan?: string; jenis?: string; galat?: string }>;
}) {
  const { id } = await params;
  const { tersimpan, jenis, galat } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const isNew = id === "baru";
  let e: Partial<Entry> = { kind: (jenis as Entry["kind"]) ?? "kegiatan", visibility: "publik", status: "published", tags: [], date_precision: "year" };
  let media: Media[] = [];
  if (!isNew) {
    const { data } = await supabase.from("entries").select("*, media(*)").eq("id", id).single();
    if (!data) notFound();
    e = data as Entry;
    media = ((data.media ?? []) as Media[]).sort((a, b) => a.sort_order - b.sort_order);
  }

  return (
    <>
      <p>
        <Link href="/admin">Semua entri</Link>
      </p>
      <h1 style={{ fontSize: "1.9rem", margin: "8px 0 20px" }}>{isNew ? "Entri baru" : e.title}</h1>
      {tersimpan && (
        <p className="notice">
          {e.status === "published" && e.visibility === "publik"
            ? "Tersimpan. Perubahan sudah tampil di situs."
            : "Tersimpan. Entri ini belum tampil publik karena masih draf atau tidak berlabel publik."}
        </p>
      )}
      {galat && <p className="notice error">{galat}</p>}

      <form action={saveEntry} className="form">
        {!isNew && <input type="hidden" name="id" value={e.id} />}
        <div className="row">
          <div className="field">
            <label htmlFor="kind">Jenis</label>
            <select id="kind" name="kind" defaultValue={e.kind}>
              {KIND_ORDER.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="category">Kategori</label>
            <input id="category" name="category" defaultValue={e.category ?? ""} list="cats" />
            <datalist id="cats">
              {["Buku", "Editor", "Jurnal", "Esai", "Modul ajar", "Media pembelajaran", "Aplikasi", "Perkantoran", "Kreatif"].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>
        <div className="field">
          <label htmlFor="title">Judul</label>
          <input id="title" name="title" required defaultValue={e.title ?? ""} />
          <span className="hint">Untuk pembicara: judul materi. Untuk pengalaman: jabatan. Untuk testimoni: nama pemberi testimoni.</span>
        </div>
        <div className="field">
          <label htmlFor="institution">Lembaga atau acara</label>
          <input id="institution" name="institution" defaultValue={e.institution ?? ""} />
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="start">Mulai</label>
            <input id="start" name="start" pattern="\d{4}(-\d{2}(-\d{2})?)?" title="Contoh: 2022, 2022-05, atau 2022-05-21" placeholder="2022 atau 2022-05 atau 2022-05-21" defaultValue={dateInput(e.start_date ?? null, e.date_precision!)} />
          </div>
          <div className="field">
            <label htmlFor="end">Selesai</label>
            <input id="end" name="end" pattern="\d{4}(-\d{2}(-\d{2})?)?" title="Contoh: 2022, 2022-05, atau 2022-05-21" placeholder="kosongkan bila satu hari" defaultValue={dateInput(e.end_date ?? null, e.date_precision!)} />
          </div>
        </div>
        <label className="check">
          <input type="checkbox" name="is_current" defaultChecked={e.is_current} /> Masih berlangsung sampai sekarang
        </label>
        <div className="row">
          <div className="field">
            <label htmlFor="level">Tingkat</label>
            <input id="level" name="level" list="levels" defaultValue={e.level ?? ""} />
            <datalist id="levels">
              {["Sekolah", "Kecamatan", "Kota", "Kabupaten", "Provinsi", "Nasional", "Internasional"].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="location">Tempat</label>
            <input id="location" name="location" defaultValue={e.location ?? ""} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="description">Uraian</label>
          <textarea id="description" name="description" defaultValue={e.description ?? ""} />
          <span className="hint">Untuk praktik baik atau karya digital: tulis masalah, solusi, dan dampaknya. Untuk testimoni: isi kutipannya, dan pastikan pemberinya sudah mengizinkan.</span>
        </div>
        <fieldset className="form" style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 16 }}>
          <legend style={{ fontWeight: 600, padding: "0 6px" }}>Khusus karya tulis</legend>
          <div className="row">
            <div className="field">
              <label htmlFor="publisher">Penerbit</label>
              <input id="publisher" name="publisher" defaultValue={e.publisher ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="isbn">ISBN</label>
              <input id="isbn" name="isbn" defaultValue={e.isbn ?? ""} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="pub_status">Status terbit</label>
            <select id="pub_status" name="pub_status" defaultValue={e.pub_status ?? "terbit"}>
              <option value="terbit">Terbit</option>
              <option value="proses">Dalam proses</option>
            </select>
          </div>
        </fieldset>
        <div className="row">
          <div className="field">
            <label htmlFor="evidence_url">Tautan bukti (Drive)</label>
            <input id="evidence_url" name="evidence_url" type="url" placeholder="https://drive.google.com/..." defaultValue={e.evidence_url ?? ""} />
            <span className="hint">Sertifikat, SK, atau halaman ISBN. Atur akses Drive ke “siapa saja yang memiliki link”.</span>
          </div>
          <div className="field">
            <label htmlFor="url">Tautan lain</label>
            <input id="url" name="url" type="url" defaultValue={e.url ?? ""} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="tags">Versi CV</label>
          <input id="tags" name="tags" defaultValue={(e.tags ?? []).join(", ")} placeholder="guru, penulis, trainer" />
          <span className="hint">Pisahkan dengan koma. Entri ikut ke versi CV yang tag-nya cocok.</span>
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="visibility">Siapa yang bisa melihat</label>
            <select id="visibility" name="visibility" defaultValue={e.visibility}>
              <option value="publik">Publik</option>
              <option value="dibagikan">Dibagikan (hanya di CV unduhan pengelola)</option>
              <option value="privat">Privat (hanya di sini)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={e.status}>
              <option value="published">Terbit</option>
              <option value="draft">Draf</option>
            </select>
          </div>
        </div>
        <div className="row">
          <label className="check">
            <input type="checkbox" name="featured" defaultChecked={e.featured} /> Tampilkan di Sorotan
          </label>
          <div className="field">
            <label htmlFor="sort_order">Urutan (angka kecil tampil lebih dulu)</label>
            <input id="sort_order" name="sort_order" type="number" defaultValue={e.sort_order ?? 0} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button className="btn btn-blue">Simpan</button>
          {!isNew && e.status === "published" && e.visibility === "publik" && e.kind !== "testimoni" && (
            <Link className="btn btn-ghost" href={`/entri/${e.id}`} target="_blank">
              Lihat di situs
            </Link>
          )}
        </div>
      </form>

      {!isNew && (
        <>
          <section className="section" aria-labelledby="h-foto">
            <h2 id="h-foto" style={{ fontSize: "1.4rem", marginBottom: 6 }}>
              Foto
            </h2>
            <p className="muted">
              Foto dikecilkan otomatis lalu disimpan di Google Drive Anda (folder Portofolio Ramli/Foto). Bila perlu, tempel tautan foto aslinya di isian di bawah foto.
              Hindari foto close-up wajah murid tanpa izin.
            </p>
            <PhotoUploader mode="media" entryId={e.id!} />
            <div className="gallery">
              {media.map((m) => (
                <figure key={m.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={storageUrl(m.storage_path) ?? ""} alt={m.caption ?? ""} />
                  <form action={updateMedia} className="form" style={{ gap: 8, marginTop: 8 }}>
                    <input type="hidden" name="media_id" value={m.id} />
                    <input aria-label="Keterangan" name="caption" placeholder="Keterangan" defaultValue={m.caption ?? ""} className="field" style={{ padding: 8, border: "1px solid var(--line)", borderRadius: 6 }} />
                    <input aria-label="Tautan foto asli di Drive" name="drive_url" placeholder="Tautan asli di Drive" defaultValue={m.drive_url ?? ""} style={{ padding: 8, border: "1px solid var(--line)", borderRadius: 6 }} />
                    <input aria-label="Urutan" name="sort_order" type="number" defaultValue={m.sort_order} style={{ padding: 8, border: "1px solid var(--line)", borderRadius: 6, width: 90 }} />
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn btn-ghost btn-small">Simpan</button>
                      <ConfirmButton formAction={deleteMedia} message="Hapus foto ini? Foto tidak bisa dikembalikan.">
                        Hapus foto
                      </ConfirmButton>
                    </div>
                  </form>
                </figure>
              ))}
            </div>
          </section>

          {e.kind === "publikasi" && (
            <section className="section" aria-labelledby="h-sampul">
              <h2 id="h-sampul" style={{ fontSize: "1.4rem", marginBottom: 6 }}>
                Sampul buku
              </h2>
              {e.cover_path && (
                <div style={{ maxWidth: 160, margin: "12px 0" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={storageUrl(e.cover_path) ?? ""} alt="Sampul" style={{ borderRadius: 6 }} />
                  <form action={removeCover} style={{ marginTop: 8 }}>
                    <input type="hidden" name="id" value={e.id} />
                    <ConfirmButton message="Hapus sampul buku ini?">Hapus sampul</ConfirmButton>
                  </form>
                </div>
              )}
              <PhotoUploader mode="cover" entryId={e.id!} />
            </section>
          )}

          <section className="section" style={{ borderTop: "1px solid var(--line)" }}>
            <form action={deleteEntry}>
              <input type="hidden" name="id" value={e.id} />
              <ConfirmButton
                className="btn btn-ghost"
                style={{ color: "#c5221f" }}
                message="Hapus entri ini beserta semua fotonya? Tindakan ini tidak bisa dibatalkan."
              >
                Hapus entri ini beserta fotonya
              </ConfirmButton>
            </form>
          </section>
        </>
      )}
    </>
  );
}
