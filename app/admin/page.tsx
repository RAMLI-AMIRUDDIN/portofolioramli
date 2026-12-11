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

  const published = all.filter((e) => e.status === "published" && e.visibility === "publik").length;
  const alerts: { key: string; node: React.ReactNode; error?: boolean }[] = [
    !driveConfigured && {
      key: "drive",
      error: true,
      node: <>Google Drive belum tersambung, jadi foto belum bisa diunggah. Isi GAS_URL dan DRIVE_TOKEN di Vercel.</>,
    },
    !!newInv && { key: "inv", node: <Link href="/admin/undangan">{newInv} undangan narasumber baru</Link> },
    tsWaiting > 0 && { key: "ts", node: <Link href="/admin/testimoni">{tsWaiting} testimoni menunggu persetujuan</Link> },
    drafts > 0 && !status && { key: "draf", node: <Link href="/admin?status=draft#daftar">{drafts} entri masih draf</Link> },
  ].filter(Boolean) as { key: string; node: React.ReactNode; error?: boolean }[];

  return (
    <>
      <div className="dash-head">
        <h1 className="admin-title">Kelola portofolio</h1>
        <Link href="/admin/entri/baru" className="btn btn-blue btn-small dash-new">
          + Entri baru
        </Link>
      </div>

      {terhapus && (
        <p className="notice" role="status">
          Entri dihapus.
        </p>
      )}
      {diimpor && (
        <p className="notice" role="status">
          {Number(diimpor) || 0} entri berhasil diimpor sebagai draf. Periksa, lengkapi bila perlu, lalu tekan Terbitkan.
        </p>
      )}
      {alerts.length > 0 && (
        <ul className="dash-alerts" aria-label="Perlu perhatian">
          {alerts.map((a) => (
            <li key={a.key} className={a.error ? "is-error" : undefined}>
              {a.node}
            </li>
          ))}
        </ul>
      )}

      <div className="dash">
        <aside className="dash-side" aria-label="Ringkasan dan alat">
          <dl className="mini-stats">
            <div>
              <dt>Tampil di situs</dt>
              <dd>{published}</dd>
            </div>
            <div>
              <dt>Sorotan</dt>
              <dd>{all.filter((e) => e.featured).length}</dd>
            </div>
            <div>
              <dt>Unduhan 30 hari</dt>
              <dd>{dlRecent?.length ?? 0}</dd>
            </div>
            <div>
              <dt>Unduhan total</dt>
              <dd>{dlTotal ?? 0}</dd>
            </div>
          </dl>

          <section aria-labelledby="h-tambah" className="dash-box dash-box-add">
            <h2 id="h-tambah" className="dash-box-title">
              Tambah cepat
            </h2>
            <div className="quick-add">
              {QUICK.map((k) => (
                <Link key={k} href={`/admin/entri/baru?jenis=${k}`} className={`quick-btn k-${k}`}>
                  <span aria-hidden="true">+</span> {KIND_LABEL[k]}
                </Link>
              ))}
              <Link href="/admin/entri/baru" className="quick-btn">
                Jenis lain…
              </Link>
            </div>
          </section>

          {todo > 0 && (
            <section className="dash-box dash-box-gaps" aria-labelledby="h-gaps">
              <h2 id="h-gaps" className="dash-box-title">
                Perlu dilengkapi
              </h2>
              <ul className="gap-chips">
                {noPhoto && (
                  <li>
                    <Link href="/admin/profil" title="Foto tampil di beranda dan CV.">
                      Foto profil belum ada
                    </Link>
                  </li>
                )}
                {gaps.map((g) => (
                  <li key={g.key}>
                    <Link href={`/admin?perlu=${g.key}#daftar`} title={`${g.count} entri ${g.label}. ${g.hint}`} aria-current={perlu === g.key ? "true" : undefined}>
                      <b>{g.count}</b> {g.short}
                    </Link>
                  </li>
                ))}
                {noTestimoni && (
                  <li>
                    <Link href="/admin/testimoni" title="Kirim tautan testimoni ke kepala sekolah, peserta pelatihan, atau rekan.">
                      <b>0</b> testimoni
                    </Link>
                  </li>
                )}
              </ul>
            </section>
          )}

          <section className="dash-box dash-box-tools" aria-labelledby="h-alat">
            <h2 id="h-alat" className="dash-box-title">
              Alat
            </h2>
            <ul className="dash-tools">
              <li>
                <Link href="/admin/kartu">Kartu nama dan kode QR</Link>
              </li>
              <li>
                <Link href="/admin/statistik">Statistik</Link>
              </li>
              <li>
                <Link href="/admin/impor">Impor banyak entri</Link>
              </li>
              <li>
                <a href="/admin/ekspor">Cadangan data (JSON)</a>
              </li>
            </ul>
            <details className="dash-details">
              <summary>Unduh CV privat (dengan data pribadi)</summary>
              <form action="/admin/unduh" method="get" className="dl-form dl-form-compact">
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
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn btn-primary btn-small" type="submit">
                  Unduh
                </button>
              </form>
            </details>
          </section>
        </aside>

        <div className="dash-main">
          <AdminEntryList
            key={`${jenis ?? ""}|${status ?? ""}|${perlu ?? ""}`}
            entries={all}
            toggle={quickToggle}
            initialKind={jenis}
            initialStatus={status}
            initialNeed={perlu}
          />
        </div>
      </div>
    </>
  );
}
