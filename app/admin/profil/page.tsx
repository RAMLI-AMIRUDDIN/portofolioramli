import { requireAdmin } from "@/lib/supabase/server";
import { storageUrl } from "@/lib/format";
import { THEMES, type CvVersion, type Profile, type ProfilePrivate } from "@/lib/types";
import { deleteVersion, saveProfile, saveVersion, promoteProfilePhoto, deleteProfilePhoto, moveProfilePhoto } from "../actions";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { ChangePassword } from "@/components/admin/ChangePassword";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { SectionOrder } from "@/components/admin/SectionOrder";
import { PLATFORMS, platformOf } from "@/lib/social";

const SECTIONS: [string, string][] = [
  ["sorotan", "Sorotan"],
  ["garis_waktu", "Perjalanan (garis waktu)"],
  ["buku", "Buku"],
  ["paten", "Paten dan HKI"],
  ["pembicara", "Pembicara"],
  ["praktik_baik", "Praktik baik"],
  ["karya_digital", "Karya digital"],
  ["galeri", "Galeri kegiatan"],
  ["media", "Media dan liputan"],
  ["sertifikasi", "Sertifikasi dan keahlian"],
  ["testimoni", "Testimoni"],
  ["undangan", "Formulir undangan"],
];

function F({ id, label, def, type = "text", hint }: { id: string; label: string; def?: string | null; type?: string; hint?: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} type={type} defaultValue={def ?? ""} />
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export default async function ProfilAdmin({ searchParams }: { searchParams: Promise<{ tersimpan?: string; galat?: string }> }) {
  const { tersimpan, galat } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const [{ data: p }, { data: pv }, { data: versions }] = await Promise.all([
    supabase.from("profile").select("*").eq("id", 1).single(),
    supabase.from("profile_private").select("*").eq("id", 1).maybeSingle(),
    supabase.from("cv_versions").select("*").order("sort_order"),
  ]);
  const profile = p as Profile;
  const priv = (pv ?? {}) as Partial<ProfilePrivate>;
  const active = profile.sections ?? [];
  // "kosong" berarti semua bagian disembunyikan; daftar kosong berarti bawaan (semua tampil)
  const activeForUi = active.includes("kosong") ? ["kosong"] : active;

  return (
    <>
      <h1 className="admin-title">Profil</h1>
      {tersimpan && <p className="notice">Tersimpan.</p>}
      {galat && <p className="notice error">{galat}</p>}

      <section className="form-card photo-admin" aria-labelledby="h-foto">
        <h2 id="h-foto" className="form-card-title">
          Foto profil
        </h2>
        <p className="hint" style={{ marginTop: 0 }}>
          Foto utama dipakai di CV PDF dan pratinjau tautan. Foto tambahan (maks. 8) bergulir bergantian dengan foto utama di beranda.
        </p>
        <div className="photo-admin-grid">
          <figure className="photo-tile is-main">
            {profile.photo_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={storageUrl(profile.photo_path) ?? ""} alt="Foto utama" />
            ) : (
              <span className="photo-empty">Belum ada foto</span>
            )}
            <figcaption>Utama</figcaption>
          </figure>
          {(profile.photo_extra ?? []).map((x, i, arr) => (
            <figure className="photo-tile" key={x.path}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={storageUrl(x.path) ?? ""} alt={`Foto tambahan ${i + 1}`} />
              <figcaption>
                <form action={moveProfilePhoto}>
                  <input type="hidden" name="i" value={i} />
                  <input type="hidden" name="d" value="-1" />
                  <button className="icon-btn" disabled={i === 0} aria-label={`Geser foto ${i + 1} ke depan`} title="Geser ke depan">
                    ←
                  </button>
                </form>
                <form action={promoteProfilePhoto}>
                  <input type="hidden" name="i" value={i} />
                  <button className="link-btn" title="Jadikan foto utama">
                    Jadikan utama
                  </button>
                </form>
                <form action={moveProfilePhoto}>
                  <input type="hidden" name="i" value={i} />
                  <input type="hidden" name="d" value="1" />
                  <button className="icon-btn" disabled={i === arr.length - 1} aria-label={`Geser foto ${i + 1} ke belakang`} title="Geser ke belakang">
                    →
                  </button>
                </form>
                <form action={deleteProfilePhoto}>
                  <input type="hidden" name="i" value={i} />
                  <ConfirmButton message="Hapus foto ini? Berkas dipindah ke Sampah di Drive.">Hapus</ConfirmButton>
                </form>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="photo-admin-actions">
          <PhotoUploader mode="profile" />
          {(profile.photo_extra ?? []).length < 8 && <PhotoUploader mode="profile_extra" />}
        </div>
      </section>

      <form action={saveProfile} className="form">
        <fieldset className="form" style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 16, maxWidth: "none" }}>
          <legend style={{ fontWeight: 600, padding: "0 6px" }}>Tema tampilan</legend>
          <span className="hint">Pilih satu, lalu klik Simpan profil. Situs langsung berganti tampilan.</span>
          <div className="theme-picker">
            {THEMES.map((t) => (
              <label key={t.value} className="theme-option">
                <input type="radio" name="theme" value={t.value} defaultChecked={(profile.theme ?? "modern") === t.value} />
                <span className={`theme-swatch sw-${t.value}`} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <strong>{t.name}</strong>
                <span className="hint">{t.description}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <F id="full_name" label="Nama lengkap dan gelar" def={profile.full_name} />
        <div className="row">
          <F id="short_name" label="Nama singkat" def={profile.short_name} />
          <F id="city" label="Kota" def={profile.city} />
        </div>
        <F id="headline" label="Peran dalam satu baris" def={profile.headline} />
        <div className="field">
          <label htmlFor="summary">Ringkasan diri</label>
          <textarea id="summary" name="summary" defaultValue={profile.summary} />
        </div>
        <F id="email_public" label="Email yang tampil publik" type="email" def={profile.email_public} />
        <fieldset className="form social-fieldset">
          <legend>Media sosial dan profil akademik</legend>
          <span className="hint">Cukup tulis nama pengguna (boleh dengan @) atau tempel tautan profil lengkap. Kosongkan yang tidak dipakai.</span>
          <div className="social-grid">
            {PLATFORMS.map((p) => {
              const cur = (profile.links ?? []).find((l) => platformOf(l)?.key === p.key);
              return (
                <div className="field" key={p.key}>
                  <label htmlFor={`soc_${p.key}`}>{p.label}</label>
                  <input id={`soc_${p.key}`} name={`soc_${p.key}`} defaultValue={cur?.url ?? ""} placeholder={p.placeholder} autoComplete="off" />
                </div>
              );
            })}
          </div>
          <div className="field">
            <label htmlFor="links">Tautan lain (boleh dikosongkan)</label>
            <textarea
              id="links"
              name="links"
              rows={3}
              defaultValue={(profile.links ?? [])
                .filter((l) => !platformOf(l))
                .map((l) => `${l.label} | ${l.url}`)
                .join("\n")}
              placeholder={"Blog | https://...\nSitus sekolah | https://..."}
            />
            <span className="hint">Satu tautan per baris: nama | alamat.</span>
          </div>
        </fieldset>

        <fieldset className="form" style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 16 }}>
          <legend style={{ fontWeight: 600, padding: "0 6px" }}>Bagian di beranda</legend>
          <span className="hint">Centang bagian yang tampil, lalu atur urutannya dengan tombol panah. Klik Simpan profil.</span>
          <SectionOrder all={SECTIONS} active={activeForUi} />
        </fieldset>

        <fieldset className="form" style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 16, background: "var(--yellow-soft)" }}>
          <legend style={{ fontWeight: 600, padding: "0 6px" }}>Data pribadi</legend>
          <span className="hint">Tidak pernah tampil di situs. Hanya ikut di CV unduhan dari panel ini.</span>
          <div className="row">
            <F id="phone" label="Telepon/WhatsApp" def={priv.phone} />
            <F id="email_other" label="Email lain" def={priv.email_other} />
          </div>
          <div className="row">
            <F id="birth_place" label="Tempat lahir" def={priv.birth_place} />
            <F id="birth_date" label="Tanggal lahir" type="date" def={priv.birth_date} />
          </div>
          <F id="address_domicile" label="Alamat domisili" def={priv.address_domicile} />
          <F id="address_ktp" label="Alamat KTP" def={priv.address_ktp} />
          <div className="field">
            <label htmlFor="notes">Catatan</label>
            <textarea id="notes" name="notes" defaultValue={priv.notes ?? ""} />
          </div>
        </fieldset>
        <div>
          <button className="btn btn-blue">Simpan profil</button>
        </div>
      </form>

      <section className="section" id="kata-sandi">
        <h2 style={{ fontSize: "1.5rem", marginBottom: 12 }}>Kata sandi</h2>
        <ChangePassword />
      </section>

      <section className="section" id="versi">
        <h2 style={{ fontSize: "1.5rem", marginBottom: 8 }}>Versi CV</h2>
        <p className="muted">Setiap versi memuat entri yang tag-nya cocok. Kosongkan tag untuk memuat semuanya.</p>
        {[...((versions ?? []) as CvVersion[]), null].map((v) => (
          <form key={v?.id ?? "baru"} action={saveVersion} className="form" style={{ borderTop: "1px solid var(--line)", paddingTop: 16, marginTop: 16, maxWidth: "none" }}>
            {v && <input type="hidden" name="id" value={v.id} />}
            <div className="row" style={{ gridTemplateColumns: "1fr 1fr 1fr 90px" }}>
              <F id="name" label={v ? "Nama" : "Nama versi baru"} def={v?.name} />
              <F id="slug" label="Alamat (huruf kecil)" def={v?.slug} />
              <F id="tags" label="Tag" def={v?.tags.join(", ")} />
              <F id="sort_order" label="Urutan" type="number" def={String(v?.sort_order ?? 0)} />
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <label className="check">
                <input type="checkbox" name="is_public" defaultChecked={v?.is_public ?? true} /> Bisa diunduh publik
              </label>
              <button className="btn btn-ghost btn-small">{v ? "Simpan" : "Tambah versi"}</button>
              {v && (
                <ConfirmButton formAction={deleteVersion} message="Hapus versi CV ini? Tautan publiknya tidak akan berfungsi lagi.">
                  Hapus
                </ConfirmButton>
              )}
            </div>
          </form>
        ))}
      </section>
    </>
  );
}
