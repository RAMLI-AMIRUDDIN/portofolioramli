import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { driveConfigured } from "@/lib/drive";
import { CV_STYLES, KIND_LABEL, type Entry, type EntryKind } from "@/lib/types";
import { quickToggle } from "./actions";
import { AdminEntryList } from "@/components/admin/AdminEntryList";

const QUICK: EntryKind[] = ["kegiatan", "pembicara", "penghargaan", "publikasi", "pengalaman", "praktik_baik"];

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ jenis?: string; terhapus?: string; status?: string }> }) {
  const { jenis, terhapus, status } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: entries }, { count: newInv }, { data: versions }, { count: dlTotal }, { data: dlRecent }] = await Promise.all([
    supabase.from("entries").select("*, media(storage_path, sort_order)").order("start_date", { ascending: false, nullsFirst: true }),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("status", "baru"),
    supabase.from("cv_versions").select("slug,name").order("sort_order"),
    supabase.from("cv_downloads").select("id", { count: "exact", head: true }),
    supabase.from("cv_downloads").select("version_slug").gte("created_at", since),
  ]);
  const all = ((entries ?? []) as (Entry & { media: { storage_path: string; sort_order: number }[] })[]).map((e) => ({
    ...e,
    media: [...(e.media ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  }));
  const drafts = all.filter((e) => e.status === "draft").length;

  return (
    <>
      <h1 className="admin-title">Kelola portofolio</h1>

      {!driveConfigured && (
        <p className="notice error">
          Penyimpanan Google Drive belum tersambung, jadi foto belum bisa diunggah. Isi GAS_URL dan DRIVE_TOKEN di Vercel.
        </p>
      )}
      {terhapus && <p className="notice">Entri dihapus.</p>}
      {!!newInv && (
        <p className="notice">
          Ada {newInv} undangan narasumber baru. <Link href="/admin/undangan">Buka undangan</Link>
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

      <AdminEntryList entries={all} toggle={quickToggle} initialKind={jenis} initialStatus={status} />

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
