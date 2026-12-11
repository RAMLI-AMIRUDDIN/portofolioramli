import { requireAdmin } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/origin";
import { CopyLink } from "@/components/CopyLink";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { CV_STYLES } from "@/lib/types";
import { createShareLink, deleteShareLink, revokeShareLink } from "../actions";

type Link = {
  id: string;
  token: string;
  label: string;
  version_slug: string;
  include_private: boolean;
  expires_at: string | null;
  revoked: boolean;
  style?: string;
  view_count: number;
  last_viewed_at: string | null;
  created_at: string;
};

const fmt = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default async function TautanAdmin({ searchParams }: { searchParams: Promise<{ dibuat?: string; galat?: string }> }) {
  const { dibuat, galat } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const [{ data: links }, { data: versions }] = await Promise.all([
    supabase.from("share_links").select("*").order("created_at", { ascending: false }),
    supabase.from("cv_versions").select("slug,name").order("sort_order"),
  ]);
  const list = (links ?? []) as Link[];
  const base = await requestOrigin();
  const now = Date.now();

  return (
    <>
      <h1 className="admin-title">Tautan CV khusus</h1>
      <p className="muted" style={{ maxWidth: "64ch" }}>
        Buat tautan rahasia untuk mengirim CV ke lembaga tertentu, misalnya untuk lamaran atau administrasi. Tautan ini memuat entri
        berlabel “dibagikan”, bisa memuat data pribadi bila Anda pilih, berlaku sampai tanggal tertentu, dan bisa dicabut kapan saja.
      </p>
      {dibuat && <p className="notice">Tautan dibuat. Salin dari daftar di bawah, lalu kirimkan.</p>}
      {galat && <p className="notice error">{galat}</p>}

      <form action={createShareLink} className="form" style={{ margin: "20px 0 32px", maxWidth: "none" }}>
        <div className="row">
          <div className="field">
            <label htmlFor="label">Untuk siapa</label>
            <input id="label" name="label" required maxLength={120} placeholder="Contoh: Lamaran Dinas Pendidikan Jeneponto" />
          </div>
          <div className="field">
            <label htmlFor="version_slug">Versi CV</label>
            <select id="version_slug" name="version_slug" defaultValue="lengkap">
              {(versions ?? []).map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="days">Berlaku selama</label>
            <select id="days" name="days" defaultValue="30">
              <option value="7">7 hari</option>
              <option value="30">30 hari</option>
              <option value="90">90 hari</option>
              <option value="365">1 tahun</option>
              <option value="0">Tanpa batas</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="style">Gaya PDF</label>
            <select id="style" name="style" defaultValue="klasik">
              {CV_STYLES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.name}: {g.description}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="row">
          <label className="check" style={{ alignSelf: "end", paddingBottom: 10 }}>
            <input type="checkbox" name="include_private" /> Sertakan data pribadi (telepon, tanggal lahir, alamat)
          </label>
        </div>
        <div>
          <button className="btn btn-blue">Buat tautan</button>
        </div>
      </form>

      {!list.length && <p className="muted">Belum ada tautan.</p>}
      <ul className="list">
        {list.map((l) => {
          const url = `${base}/cv-khusus/${l.token}`;
          const expired = l.expires_at && new Date(l.expires_at).getTime() < now;
          const state = l.revoked ? "dicabut" : expired ? "kedaluwarsa" : "aktif";
          return (
            <li key={l.id}>
              <span className="when">
                {fmt(l.created_at)}
                <br />
                <strong style={{ color: state === "aktif" ? "var(--blue)" : "var(--muted)" }}>{state}</strong>
              </span>
              <span className="what">
                <strong>{l.label}</strong>
                <span>
                  Versi {(versions ?? []).find((v) => v.slug === l.version_slug)?.name ?? l.version_slug}
                  {l.style && l.style !== "klasik" ? `, gaya ${CV_STYLES.find((g) => g.value === l.style)?.name ?? l.style}` : ""}
                  {l.include_private ? ", dengan data pribadi" : ""}
                  {l.expires_at ? `, berlaku sampai ${fmt(l.expires_at)}` : ", tanpa batas waktu"}
                  {`, dibuka ${l.view_count} kali`}
                  {l.last_viewed_at ? ` (terakhir ${fmt(l.last_viewed_at)})` : ""}
                </span>
                <span style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                  {state === "aktif" && (
                    <>
                      <CopyLink url={url} />
                      <a
                        className="btn btn-ghost btn-small"
                        href={`https://wa.me/?text=${encodeURIComponent(`CV ${l.label}: ${url}`)}`}
                        target="_blank"
                        rel="noopener"
                      >
                        Kirim lewat WhatsApp
                      </a>
                      <a className="btn btn-ghost btn-small" href={url} target="_blank" rel="noopener">
                        Buka
                      </a>
                      <form action={revokeShareLink}>
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmButton message="Cabut tautan ini? Orang yang memegang tautan tidak bisa membukanya lagi.">Cabut</ConfirmButton>
                      </form>
                    </>
                  )}
                  {state !== "aktif" && (
                    <form action={deleteShareLink}>
                      <input type="hidden" name="id" value={l.id} />
                      <button className="btn btn-ghost btn-small">Hapus dari daftar</button>
                    </form>
                  )}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
