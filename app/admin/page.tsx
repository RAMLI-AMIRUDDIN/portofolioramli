import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { driveConfigured } from "@/lib/drive";
import { CV_STYLES, KIND_LABEL, type Entry, type EntryKind } from "@/lib/types";
import { quickToggle } from "./actions";
import { AdminEntryList } from "@/components/admin/AdminEntryList";
import { countGaps } from "@/lib/gaps";

const QUICK: EntryKind[] = ["kegiatan", "pembicara", "penghargaan", "publikasi", "pengalaman", "praktik_baik"];

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ jenis?: string; terhapus?: string; status?: string; perlu?: string; diimpor?: string }> }) {
  const { jenis, terhapus, status, perlu, diimpor } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: entries }, { count: newInv }, { data: versions }, { count: dlTotal }, { data: dlRecent }, { data: prof }] = await Promise.all([
    supabase.from("entries").select("*, media(storage_path, sort_order)").order("start_date", { ascending: false, nullsFirst: true }),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("status", "baru"),
    supabase.from("cv_versions").select("slug,name").order("sort_order"),
    supabase.from("cv_downloads").select("id", { count: "exact", head: true }),
    supabase.from("cv_downloads").select("version_slug").gte("created_at", since),
    supabase.from("profile").select("photo_path").eq("id", 1).maybeSingle(),
  ]);
  const all = ((entries ?? []) as (Entry & { media: { storage_path: string; sort_order: number }[] })[]).map((e) => ({
    ...e,
    media: [...(e.media ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  }));
  const drafts = all.filter((e) => e.status === "draft").length;
  const gaps = countGaps(all).filter((g) => g.count > 0);
  const noTestimoni = !all.some((e) => e.kind === "testimoni" && e.status === "published");
  const tsWaiting = all.filter((e) => e.kind === "testimoni" && e.status === "draft").length;
  const noPhoto = !prof?.photo_path;
  const todo = gaps.length + Number(noTestimoni) + Number(noPhoto);

  return (
    <>
      <h1 className="admin-title">Kelola portofolio</h1>

      {!driveConfigured && (
        <p className="notice error">
          Penyimpanan Google Drive belum tersambung, jadi foto belum bisa diunggah. Isi GAS_URL dan DRIVE_TOKEN di Vercel.
        </p>
      )}
      {terhapus && <p className="notice">Entri dihapus.</p>}
      {diimpor && (
        <p className="notice" role="status">
          {Number(diimpor) || 0} entri berhasil diimpor sebagai draf. Periksa satu per satu, lengkapi bila perlu, lalu tekan Terbitkan.
        </p>
      )}
      {!!newInv && (
        <p className="notice">
          Ada {newInv} undangan narasumber baru. <Link href="/admin/undangan">Buka undangan</Link>
        </p>
      )}
      {tsWaiting > 0 && (
        <p className="notice">
          {tsWaiting} testimoni menunggu persetujuan. <Link href="/admin/testimoni">Tinjau testimoni</Link>
        </p>
      )}
      {drafts > 0 && !status && (
        <p className="notice">
          {drafts} entri masih draf dan belum tampil. <Link href="/admin?status=draft">Lihat draf</Link>
        </p>
      )}

      <section aria-labelledby="h-tambah" className="quick-add">
        <h2 id="h-tambah" className="visually-hidden">
          Tambah cepat
        </h2>
        {QUICK.map((k) => (
          <Link key={k} href={`/admin/entri/baru?jenis=${k}`} className={`quick-btn k-${k}`}>
            <span aria-hidden="true">+</span> {KIND_LABEL[k]}
          </Link>
        ))}
        <Link href="/admin/entri/baru" className="quick-btn">
          Jenis lain…
        </Link>
        <Link href="/admin/impor" className="quick-btn">
          Impor banyak…
        </Link>
      </section>

      <div className="stat-grid">
        <div className="stat">
          <b>{all.filter((e) => e.status === "published" && e.visibility === "publik").length}</b>
          <span>entri tampil di situs</span>
        </div>
        <div className="stat">
          <b>{all.filter((e) => e.featured).length}</b>
          <span>di Sorotan beranda</span>
        </div>
        <div className="stat">
          <b>{dlRecent?.length ?? 0}</b>
          <span>unduhan CV 30 hari terakhir</span>
        </div>
        <div className="stat">
          <b>{dlTotal ?? 0}</b>
          <span>unduhan CV sejak awal</span>
        </div>
      </div>
      <p style={{ marginTop: -12, marginBottom: 24 }}>
        <Link href="/admin/statistik">Lihat statistik lengkap</Link>
      </p>

      {todo > 0 && (
        <section className="form-card gaps" aria-labelledby="h-gaps">
          <h2 id="h-gaps" className="form-card-title">
            Perlu dilengkapi
          </h2>
          <ul className="gap-list">
            {noPhoto && (
              <li>
                <Link href="/admin/profil" className="gap-item">
                  <b>Foto profil</b>
                  <span>
                    belum diunggah
                    <small>Foto tampil di beranda dan CV.</small>
                  </span>
                </Link>
              </li>
            )}
            {gaps.map((g) => (
              <li key={g.key}>
                <Link href={`/admin?perlu=${g.key}#daftar`} className="gap-item" aria-current={perlu === g.key ? "true" : undefined}>
                  <b>{g.count}</b>
                  <span>
                    {g.label}
                    <small>{g.hint}</small>
                  </span>
                </Link>
              </li>
            ))}
            {noTestimoni && (
              <li>
                <Link href="/admin/testimoni" className="gap-item">
                  <b>0</b>
                  <span>
                    testimoni
                    <small>Kirim tautan testimoni ke kepala sekolah, peserta pelatihan, atau rekan.</small>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </section>
      )}

      <AdminEntryList
        key={`${jenis ?? ""}|${status ?? ""}|${perlu ?? ""}`}
        entries={all}
        toggle={quickToggle}
        initialKind={jenis}
        initialStatus={status}
        initialNeed={perlu}
      />

      <section className="form-card" style={{ marginTop: 32 }} aria-labelledby="h-unduh">
        <h2 id="h-unduh" className="form-card-title">
          Unduh CV lengkap dan cadangan
        </h2>
        <p className="muted">CV ini menyertakan entri “CV khusus” serta telepon, tanggal lahir, dan alamat. Hanya untuk Anda.</p>
        <form action="/admin/unduh" method="get" className="dl-form">
          <div className="field">
            <label htmlFor="dl-versi">Versi</label>
            <select id="dl-versi" name="versi" defaultValue="lengkap">
              {(versions ?? []).map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dl-gaya">Gaya PDF</label>
            <select id="dl-gaya" name="gaya" defaultValue="klasik">
              {CV_STYLES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.name}: {g.description}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary" type="submit">
            Unduh CV privat
          </button>
        </form>
        <div className="filters" style={{ marginTop: 16 }}>
          <a className="filter" href="/admin/ekspor">
            Cadangan data (JSON)
          </a>
        </div>
      </section>
    </>
  );
}
