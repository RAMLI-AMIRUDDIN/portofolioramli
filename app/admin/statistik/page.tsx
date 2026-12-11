import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { BarList } from "@/components/admin/BarList";
import { CV_STYLES } from "@/lib/types";

export const metadata: Metadata = { title: "Statistik" };

const TZ = "Asia/Makassar";
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12" menurut zona WITA */
const monthKey = (d: string | Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).slice(0, 7);

function lastMonths(n: number) {
  const out: string[] = [];
  const [y, m] = monthKey(new Date()).split("-").map(Number);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}
const monthLabel = (k: string) => `${BULAN[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`;
const fmt = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

type Dl = { version_slug: string; style: string | null; created_at: string };
type Sl = { id: string; label: string; view_count: number; last_viewed_at: string | null; revoked: boolean; expires_at: string | null };
type Inv = { created_at: string; status: string };

export default async function Statistik() {
  const { supabase } = (await requireAdmin())!;
  const [{ data: dl }, { data: links }, { data: inv }, { data: versions }, { data: tlinks }, { data: tents }] = await Promise.all([
    supabase.from("cv_downloads").select("version_slug, style, created_at").order("created_at", { ascending: false }).limit(20000),
    supabase.from("share_links").select("id, label, view_count, last_viewed_at, revoked, expires_at").order("view_count", { ascending: false }),
    supabase.from("invitations").select("created_at, status"),
    supabase.from("cv_versions").select("slug, name").order("sort_order"),
    supabase.from("testimonial_links").select("id, label, used_count, max_uses").order("used_count", { ascending: false }),
    supabase.from("entries").select("status, tags").eq("kind", "testimoni"),
  ]);
  const tl = (tlinks ?? []) as { id: string; label: string; used_count: number; max_uses: number }[];
  const ts = (tents ?? []) as { status: string; tags: string[] }[];
  const tsPublic = ts.filter((t) => t.tags?.includes("kiriman-publik"));
  const downloads = (dl ?? []) as Dl[];
  const shares = (links ?? []) as Sl[];
  const invites = (inv ?? []) as Inv[];
  const since30 = Date.now() - 30 * 864e5;
  const recent = downloads.filter((d) => new Date(d.created_at).getTime() >= since30);
  const months = lastMonths(6);
  const views = shares.reduce((a, l) => a + l.view_count, 0);

  const byVersion = (versions ?? []).map((v: { slug: string; name: string }) => ({
    label: v.name,
    value: downloads.filter((d) => d.version_slug === v.slug).length,
    note: `${recent.filter((d) => d.version_slug === v.slug).length} dlm 30 hari`,
  }));
  const byStyle = CV_STYLES.map((g) => ({
    label: g.name,
    value: downloads.filter((d) => (d.style ?? "klasik") === g.value).length,
    note: `${recent.filter((d) => (d.style ?? "klasik") === g.value).length} dlm 30 hari`,
  }));
  const dlMonthly = months.map((k) => ({ label: monthLabel(k), value: downloads.filter((d) => monthKey(d.created_at) === k).length }));
  const invMonthly = months.map((k) => ({ label: monthLabel(k), value: invites.filter((i) => monthKey(i.created_at) === k).length }));
  const topLinks = shares.filter((l) => l.view_count > 0).slice(0, 5);

  return (
    <>
      <h1 className="admin-title">Statistik</h1>
      <p className="muted" style={{ marginTop: -8 }}>
        Unduhan dari mesin pencari dan pratinjau WhatsApp tidak dihitung. Waktu memakai WITA.
      </p>

      <div className="stat-grid">
        <div className="stat">
          <b>{downloads.length}</b>
          <span>unduhan CV sejak awal</span>
        </div>
        <div className="stat">
          <b>{recent.length}</b>
          <span>unduhan 30 hari terakhir</span>
        </div>
        <div className="stat">
          <b>{views}</b>
          <span>kali tautan CV khusus dibuka</span>
        </div>
        <div className="stat">
          <b>{invites.length}</b>
          <span>pesan undangan masuk</span>
        </div>
      </div>

      <div className="stat-panels">
        <section className="form-card" aria-labelledby="h-bulan">
          <h2 id="h-bulan" className="form-card-title">
            Unduhan CV per bulan
          </h2>
          <BarList rows={dlMonthly} unit="unduhan" empty="Belum ada unduhan dalam 6 bulan terakhir." />
        </section>

        <section className="form-card" aria-labelledby="h-versi">
          <h2 id="h-versi" className="form-card-title">
            Unduhan per versi CV
          </h2>
          <BarList rows={byVersion} unit="unduhan" />
        </section>

        <section className="form-card" aria-labelledby="h-gaya">
          <h2 id="h-gaya" className="form-card-title">
            Unduhan per gaya PDF
          </h2>
          <BarList rows={byStyle} unit="unduhan" />
          <p className="muted" style={{ fontSize: "0.85rem", marginBottom: 0 }}>
            Pilihan gaya tersedia sejak 11 Desember 2026; unduhan sebelumnya tercatat sebagai Klasik.
          </p>
        </section>

        <section className="form-card" aria-labelledby="h-undangan">
          <h2 id="h-undangan" className="form-card-title">
            Pesan undangan per bulan
          </h2>
          <BarList rows={invMonthly} unit="pesan" empty="Belum ada pesan dalam 6 bulan terakhir." />
          <p style={{ marginBottom: 0 }}>
            <Link href="/admin/undangan">Buka pesan undangan</Link>
          </p>
        </section>
      </div>

      <section className="form-card" aria-labelledby="h-ts" style={{ marginTop: 20 }}>
        <h2 id="h-ts" className="form-card-title">
          Testimoni lewat tautan
        </h2>
        <p className="muted" style={{ marginBottom: 4 }}>
          {tsPublic.length} kiriman: {tsPublic.filter((t) => t.status === "published").length} sudah tampil,{" "}
          {tsPublic.filter((t) => t.status === "draft").length} menunggu atau disembunyikan. <Link href="/admin/testimoni">Kelola testimoni</Link>
        </p>
        <BarList
          rows={tl.slice(0, 8).map((l) => ({ label: l.label, value: l.used_count, note: `dari ${l.max_uses}` }))}
          unit="kiriman"
          empty="Belum ada kiriman lewat tautan testimoni."
        />
      </section>

      <section className="form-card" aria-labelledby="h-tautan" style={{ marginTop: 20 }}>
        <h2 id="h-tautan" className="form-card-title">
          Tautan CV khusus paling sering dibuka
        </h2>
        {topLinks.length ? (
          <ol className="top-links">
            {topLinks.map((l) => (
              <li key={l.id}>
                <strong>{l.label}</strong>
                <span>
                  dibuka {l.view_count} kali{l.last_viewed_at ? `, terakhir ${fmt(l.last_viewed_at)}` : ""}
                  {l.revoked ? " (dicabut)" : l.expires_at && new Date(l.expires_at).getTime() < Date.now() ? " (kedaluwarsa)" : ""}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">
            Belum ada tautan yang dibuka. <Link href="/admin/tautan">Buat tautan CV khusus</Link>
          </p>
        )}
      </section>
    </>
  );
}
