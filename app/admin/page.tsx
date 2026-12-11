import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { formatRange } from "@/lib/format";
import { KIND_LABEL, KIND_ORDER, type Entry } from "@/lib/types";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ jenis?: string; terhapus?: string }> }) {
  const { jenis, terhapus } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const [{ data: entries }, { count: newInv }, { data: versions }] = await Promise.all([
    supabase.from("entries").select("*").order("start_date", { ascending: false, nullsFirst: true }),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("status", "baru"),
    supabase.from("cv_versions").select("slug,name").order("sort_order"),
  ]);
  const all = (entries ?? []) as Entry[];
  const shown = jenis ? all.filter((e) => e.kind === jenis) : all;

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
        <Link className="filter" href="/admin" aria-pressed={!jenis}>
          Semua
        </Link>
        {KIND_ORDER.map((k) => (
          <Link key={k} className="filter" href={`/admin?jenis=${k}`} aria-pressed={jenis === k}>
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
