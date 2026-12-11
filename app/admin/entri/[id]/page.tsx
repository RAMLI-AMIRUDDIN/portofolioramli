import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { evidenceHref, storageUrl } from "@/lib/format";
import { KIND_FORM } from "@/lib/kind-form";
import { KIND_LABEL, KIND_ORDER, type Entry, type EntryKind, type Media } from "@/lib/types";
import { deleteEntry, deleteMedia, removeCover, removeEvidence, saveEntry, updateMedia } from "../../actions";
import { EvidenceUploader } from "@/components/admin/EvidenceUploader";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { EntryForm } from "@/components/admin/EntryForm";

export default async function EditEntry({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tersimpan?: string; jenis?: string; galat?: string; baru?: string }>;
}) {
  const { id } = await params;
  const { tersimpan, jenis, galat, baru } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const isNew = id === "baru";
  const kindParam = KIND_ORDER.includes(jenis as EntryKind) ? (jenis as EntryKind) : null;

  // Entri baru tanpa jenis: tampilkan pilihan jenis lebih dulu
  if (isNew && !kindParam) {
    return (
      <>
        <p>
          <Link href="/admin">← Semua entri</Link>
        </p>
        <h1 className="admin-title">Tambah apa?</h1>
        <div className="kind-grid">
          {KIND_ORDER.map((k) => (
            <Link key={k} href={`/admin/entri/baru?jenis=${k}`} className={`kind-tile k-${k}`}>
              <strong>{KIND_LABEL[k]}</strong>
              <span>{KIND_FORM[k].hint}</span>
            </Link>
          ))}
        </div>
      </>
    );
  }

  let e: Partial<Entry> = { kind: kindParam ?? "kegiatan", visibility: "publik", status: "published", tags: [], date_precision: "year" };
  let media: Media[] = [];
  if (!isNew) {
    const { data } = await supabase.from("entries").select("*, media(*)").eq("id", id).single();
    if (!data) notFound();
    e = data as Entry;
    media = ((data.media ?? []) as Media[]).sort((a, b) => a.sort_order - b.sort_order);
  }
  const { data: versions } = await supabase.from("cv_versions").select("name, tags").order("sort_order");
  const tagOptions = (versions ?? []).flatMap((v: { name: string; tags: string[] }) => v.tags.map((tag) => ({ tag, name: v.name })));
  const showPhotos = !isNew && e.kind !== "keahlian" && e.kind !== "testimoni";

  return (
    <>
      <p>
        <Link href="/admin">← Semua entri</Link>
      </p>
      <h1 className="admin-title">{isNew ? `Tambah ${KIND_LABEL[e.kind!].toLowerCase()}` : e.title}</h1>

      {tersimpan && isNew && <p className="notice">Tersimpan. Silakan isi entri berikutnya.</p>}
      {tersimpan && !isNew && (
        <p className="notice">
          {e.status === "published" && e.visibility === "publik"
            ? "Tersimpan dan sudah tampil di situs."
            : "Tersimpan. Belum tampil publik karena masih draf atau tidak untuk semua orang."}
          {baru && showPhotos && " Sekarang Anda bisa menambahkan foto di bagian bawah."}
          {e.status === "published" && e.visibility === "publik" && e.kind !== "testimoni" && (
            <>
              {" "}
              <Link href={`/entri/${e.id}`} target="_blank">
                Lihat di situs
              </Link>
            </>
          )}
        </p>
      )}
      {galat && <p className="notice error">{galat}</p>}

      <EntryForm key={e.id ?? `baru-${e.kind}`} entry={e} isNew={isNew} tagOptions={tagOptions} action={saveEntry} />

      {isNew && <p className="muted" style={{ marginTop: 12 }}>Foto bisa ditambahkan setelah entri disimpan.</p>}

      {showPhotos && (
        <section className="form-card" id="foto" aria-labelledby="h-foto">
          <h2 id="h-foto" className="form-card-title">
            Foto ({media.length})
          </h2>
          <p className="muted">
            Bisa pilih beberapa foto sekaligus. Foto dikecilkan otomatis lalu disimpan di Google Drive (folder Portofolio Ramli/Foto).
            Hindari foto close-up wajah murid tanpa izin.
          </p>
          <PhotoUploader mode="media" entryId={e.id!} />
          {media.length > 0 && (
            <div className="photo-grid">
              {media.map((m, i) => (
                <figure key={m.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={storageUrl(m.storage_path) ?? ""} alt={m.caption ?? ""} loading="lazy" />
                  <form action={updateMedia} className="photo-meta">
                    <input type="hidden" name="media_id" value={m.id} />
                    <input aria-label="Keterangan foto" name="caption" placeholder="Keterangan foto" defaultValue={m.caption ?? ""} />
                    <details>
                      <summary>Lainnya</summary>
                      <input aria-label="Tautan foto asli di Drive" name="drive_url" placeholder="Tautan foto asli (opsional)" defaultValue={m.drive_url ?? ""} />
                      <label>
                        Urutan <input name="sort_order" type="number" defaultValue={m.sort_order ?? i} style={{ width: 80 }} />
                      </label>
                    </details>
                    <div className="photo-actions">
                      <button className="btn btn-ghost btn-small">Simpan</button>
                      <ConfirmButton formAction={deleteMedia} message="Hapus foto ini? Foto juga dipindah ke Sampah di Drive.">
                        Hapus
                      </ConfirmButton>
                    </div>
                  </form>
                </figure>
              ))}
            </div>
          )}
        </section>
      )}

      {!isNew && e.kind && KIND_FORM[e.kind]?.evidence && (
        <section className="form-card" id="bukti" aria-labelledby="h-bukti">
          <h2 id="h-bukti" className="form-card-title">
            Berkas bukti
          </h2>
          <p className="muted">
            Unggah sertifikat, SK, piagam, atau surat tugas (PDF atau foto, maks. 4 MB). Berkas disimpan di Google Drive dan tampil sebagai tombol “Lihat
            bukti” di halaman entri.
          </p>
          {e.evidence_url && (
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
              <a href={evidenceHref(e.evidence_url) ?? "#"} target="_blank" rel="noopener">
                {e.evidence_url.startsWith("drive:") ? "Buka berkas bukti" : "Buka tautan bukti"}
              </a>
              <form action={removeEvidence}>
                <input type="hidden" name="id" value={e.id} />
                <ConfirmButton message="Hapus bukti dari entri ini? Berkas unggahan dipindah ke Sampah di Drive.">Hapus bukti</ConfirmButton>
              </form>
            </div>
          )}
          <EvidenceUploader entryId={e.id!} hasFile={!!e.evidence_url?.startsWith("drive:")} />
        </section>
      )}

      {!isNew && e.kind === "publikasi" && (
        <section className="form-card" aria-labelledby="h-sampul">
          <h2 id="h-sampul" className="form-card-title">
            Sampul
          </h2>
          {e.cover_path ? (
            <div className="cover-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={storageUrl(e.cover_path) ?? ""} alt="Sampul" />
              <form action={removeCover}>
                <input type="hidden" name="id" value={e.id} />
                <ConfirmButton message="Hapus sampul ini?">Hapus sampul</ConfirmButton>
              </form>
            </div>
          ) : (
            <p className="muted">Belum ada sampul. Situs menampilkan sampul berwarna berisi judul.</p>
          )}
          <PhotoUploader mode="cover" entryId={e.id!} />
        </section>
      )}

      {!isNew && (
        <section className="danger-zone">
          <form action={deleteEntry}>
            <input type="hidden" name="id" value={e.id} />
            <ConfirmButton
              className="btn btn-ghost"
              style={{ color: "#c5221f" }}
              message="Hapus entri ini beserta semua fotonya? Tindakan ini tidak bisa dibatalkan."
            >
              Hapus entri ini
            </ConfirmButton>
          </form>
        </section>
      )}
    </>
  );
}
