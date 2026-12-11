import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/origin";
import { CopyLink } from "@/components/CopyLink";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import type { Entry } from "@/lib/types";
import {
  createTestimonialLink,
  deleteTestimonial,
  deleteTestimonialLink,
  revokeTestimonialLink,
  setTestimonialStatus,
} from "../actions";

export const metadata: Metadata = { title: "Testimoni" };

type TLink = { id: string; token: string; label: string; expires_at: string | null; revoked: boolean; max_uses: number; used_count: number; created_at: string };

const fmt = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Makassar" });

function Quote({ e, children }: { e: Entry & { created_at?: string }; children: React.ReactNode }) {
  return (
    <li className="ts-item">
      <blockquote>{e.description}</blockquote>
      <p className="ts-who">
        <strong>{e.title}</strong>
        {e.institution && <span>{e.institution}</span>}
        {e.tags?.includes("kiriman-publik") && <span className="b">lewat tautan</span>}
      </p>
      <div className="ts-actions">{children}</div>
    </li>
  );
}

export default async function TestimoniAdmin({ searchParams }: { searchParams: Promise<{ dibuat?: string; galat?: string }> }) {
  const { dibuat, galat } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const [{ data: links }, { data: rows }, { data: prof }] = await Promise.all([
    supabase.from("testimonial_links").select("*").order("created_at", { ascending: false }),
    supabase.from("entries").select("*").eq("kind", "testimoni").order("created_at", { ascending: false }),
    supabase.from("profile").select("short_name").eq("id", 1).single(),
  ]);
  const list = (links ?? []) as TLink[];
  const all = (rows ?? []) as (Entry & { created_at?: string })[];
  const pending = all.filter((e) => e.status === "draft");
  const shown = all.filter((e) => e.status === "published");
  const base = await requestOrigin();
  const now = Date.now();
  const nama = prof?.short_name ?? "saya";

  return (
    <>
      <h1 className="admin-title">Testimoni</h1>
      <p className="muted" style={{ maxWidth: "64ch", marginTop: -8 }}>
        Kirim tautan ke kepala sekolah, peserta pelatihan, atau rekan agar mereka menulis testimoni sendiri. Kiriman masuk ke bawah ini dan baru tampil di
        situs setelah Anda setujui.
      </p>
      {dibuat && <p className="notice">Tautan dibuat. Salin dari daftar, lalu kirimkan.</p>}
      {galat && <p className="notice error">{galat}</p>}

      <section className="form-card" aria-labelledby="h-tunggu" style={{ marginBottom: 24 }}>
        <h2 id="h-tunggu" className="form-card-title">
          Menunggu persetujuan ({pending.length})
        </h2>
        {pending.length ? (
          <ul className="ts-list">
            {pending.map((e) => (
              <Quote key={e.id} e={e}>
                <form action={setTestimonialStatus}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="status" value="published" />
                  <button className="btn btn-blue btn-small">Setujui dan tampilkan</button>
                </form>
                <Link className="btn btn-ghost btn-small" href={`/admin/entri/${e.id}`}>
                  Sunting dulu
                </Link>
                <form action={deleteTestimonial}>
                  <input type="hidden" name="id" value={e.id} />
                  <ConfirmButton message="Hapus testimoni ini? Tidak bisa dibatalkan.">Hapus</ConfirmButton>
                </form>
              </Quote>
            ))}
          </ul>
        ) : (
          <p className="muted">Tidak ada testimoni yang menunggu.</p>
        )}
      </section>

      <section className="form-card" aria-labelledby="h-tautan-ts">
        <h2 id="h-tautan-ts" className="form-card-title">
          Tautan undangan testimoni
        </h2>
        <form action={createTestimonialLink} className="form" style={{ margin: "12px 0 20px", maxWidth: "none" }}>
          <div className="row">
            <div className="field">
              <label htmlFor="ts-label">Untuk siapa atau kegiatan apa</label>
              <input id="ts-label" name="label" required maxLength={120} placeholder="Contoh: Peserta IHT SMPN 28 Makassar" />
            </div>
            <div className="field">
              <label htmlFor="ts-days">Berlaku selama</label>
              <select id="ts-days" name="days" defaultValue="30">
                <option value="7">7 hari</option>
                <option value="30">30 hari</option>
                <option value="90">90 hari</option>
                <option value="0">Tanpa batas</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ts-max">Paling banyak kiriman</label>
              <input id="ts-max" name="max_uses" type="number" min={1} max={500} defaultValue={30} />
            </div>
          </div>
          <div>
            <button className="btn btn-blue">Buat tautan</button>
          </div>
        </form>

        {!list.length && <p className="muted">Belum ada tautan.</p>}
        <ul className="list">
          {list.map((l) => {
            const url = `${base}/testimoni/${l.token}`;
            const expired = l.expires_at && new Date(l.expires_at).getTime() < now;
            const full = l.used_count >= l.max_uses;
            const state = l.revoked ? "dicabut" : expired ? "kedaluwarsa" : full ? "penuh" : "aktif";
            const wa = `Assalamu'alaikum. Mohon kesediaan Bapak/Ibu menulis testimoni singkat tentang ${l.label} bersama ${nama}, untuk portofolio saya. Cukup 2–4 kalimat di tautan ini: ${url} Terima kasih banyak.`;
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
                    {l.used_count} dari {l.max_uses} kiriman
                    {l.expires_at ? `, berlaku sampai ${fmt(l.expires_at)}` : ", tanpa batas waktu"}
                  </span>
                  <span style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                    {state === "aktif" ? (
                      <>
                        <CopyLink url={url} />
                        <a className="btn btn-ghost btn-small" href={`https://wa.me/?text=${encodeURIComponent(wa)}`} target="_blank" rel="noopener">
                          Kirim lewat WhatsApp
                        </a>
                        <form action={revokeTestimonialLink}>
                          <input type="hidden" name="id" value={l.id} />
                          <ConfirmButton message="Cabut tautan ini? Orang yang memegangnya tidak bisa mengirim testimoni lagi.">Cabut</ConfirmButton>
                        </form>
                      </>
                    ) : (
                      <form action={deleteTestimonialLink}>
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
      </section>

      <section className="form-card" aria-labelledby="h-tampil" style={{ marginTop: 24 }}>
        <h2 id="h-tampil" className="form-card-title">
          Tampil di situs ({shown.length})
        </h2>
        {shown.length ? (
          <ul className="ts-list">
            {shown.map((e) => (
              <Quote key={e.id} e={e}>
                <form action={setTestimonialStatus}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="status" value="draft" />
                  <button className="btn btn-ghost btn-small">Sembunyikan</button>
                </form>
                <Link className="btn btn-ghost btn-small" href={`/admin/entri/${e.id}`}>
                  Sunting
                </Link>
              </Quote>
            ))}
          </ul>
        ) : (
          <p className="muted">
            Belum ada. Anda juga bisa <Link href="/admin/entri/baru?jenis=testimoni">menulis testimoni sendiri</Link> dari kutipan yang sudah ada.
          </p>
        )}
      </section>
    </>
  );
}
