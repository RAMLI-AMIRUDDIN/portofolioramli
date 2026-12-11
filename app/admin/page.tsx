import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { driveConfigured } from "@/lib/drive";
import { formatRange } from "@/lib/format";
import { KIND_LABEL, KIND_ORDER, type Entry } from "@/lib/types";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ jenis?: string; terhapus?: string; status?: string }> }) {
  const { jenis, terhapus, status } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: entries }, { count: newInv }, { data: versions }, { count: dlTotal }, { data: dlRecent }] = await Promise.all([
    supabase.from("entries").select("*").order("start_date", { ascending: false, nullsFirst: true }),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("status", "baru"),
    supabase.from("cv_versions").select("slug,name").order("sort_order"),
    supabase.from("cv_downloads").select("id", { count: "exact", head: true }),
    supabase.from("cv_downloads").select("version_slug").gte("created_at", since),
  ]);
  const perVersion = new Map<string, number>();
  for (const d of dlRecent ?? []) perVersion.set(d.version_slug, (perVersion.get(d.version_slug) ?? 0) + 1);
  const all = (entries ?? []) as Entry[];
  const shown = all.filter((e) => (!jenis || e.kind === jenis) && (!status || e.status === status));

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: "2rem" }}>Riwayat dan pencapaian</h1>
          <p>{all.length} entri. Ketuk salah satu untuk mengubah atau menambah foto.</p>
        </div>
        <Link href="/admin/entri/baru" className="btn btn-primary">
          Tambah entri
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <b>{all.filter((e) => e.status === "published" && e.visibility === "publik").length}</b>
          <span>entri tampil publik</span>
        </div>
        <Link className="stat" href="/admin?status=draft" style={{ textDecoration: "none", color: "inherit" }}>
          <b>{all.filter((e) => e.status === "draft").length}</b>
          <span>draf belum terbit, ketuk untuk melihat</span>
        </Link>
        <div className="stat">
          <b>{dlTotal ?? 0}</b>
          <span>unduhan CV sejak awal</span>
        </div>
        <div className="stat">
          <b>{dlRecent?.length ?? 0}</b>
          <span>
            unduhan 30 hari terakhir
            {perVersion.size > 0 &&
              `: ${[...perVersion.entries()].map(([k, n]) => `${(versions ?? []).find((v) => v.slug === k)?.name ?? k} ${n}`).join(", ")}`}
          </span>
        </div>
      </div>

      {!driveConfigured && (
        <p className="notice error">
          Penyimpanan Google Drive belum tersambung, jadi foto belum bisa diunggah. Ikuti panduan pemasangan Apps Script, lalu isi
          GAS_URL dan DRIVE_TOKEN di Vercel.
        </p>
      )}
      {terhapus && <p className="notice">Entri dihapus.</p>}
      {!!newInv && (
        <p className="notice">
          Ada {newInv} undangan baru. <Link href="/admin/undangan">Buka undangan</Link>
        </p>
      )}

      <details style={{ margin: "16px 0 24px" }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Unduh CV lengkap dengan data pribadi</summary>
        <p className="muted" style={{ marginTop: 8 }}>
          Versi ini menyertakan entri berlabel “dibagikan” serta nomor telepon, tanggal lahir, dan alamat. Hanya bisa diunduh dari sini.
        </p>
        <div className="filters">
          {(versions ?? []).map((v) => (
            <a key={v.slug} className="filter" href={`/admin/unduh?versi=${v.slug}`}>
              {v.name}
            </a>
          ))}
          <a className="filter" href="/admin/ekspor">
            Cadangan data (JSON)
          </a>
        </div>
      </details>

      <div className="filters" role="group" aria-label="Saring jenis">
        <Link className="filter" href="/admin" aria-current={!jenis && !status ? "page" : undefined}>
          Semua
        </Link>
        {KIND_ORDER.map((k) => (
          <Link key={k} className="filter" href={`/admin?jenis=${k}`} aria-current={jenis === k ? "page" : undefined}>
            {KIND_LABEL[k]} ({all.filter((e) => e.kind === k).length})
          </Link>
        ))}
      </div>

      <ul className="list">
        {shown.map((e) => (
          <li key={e.id}>
            <span className="when">{formatRange(e) || "Tanpa tanggal"}</span>
            <span className="what">
              <strong>
                <Link href={`/admin/entri/${e.id}`}>{e.title}</Link>
              </strong>
              <span>
                {KIND_LABEL[e.kind]}
                {e.status === "draft" && " · draf"}
                {e.visibility !== "publik" && ` · ${e.visibility}`}
                {e.featured && " · sorotan"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
