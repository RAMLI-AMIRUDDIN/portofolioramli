import type { Metadata } from "next";
import { requireAdmin } from "@/lib/supabase/server";
import { CARD_TARGETS, cardQuery, parseCardOptions } from "@/lib/kartu";

export const metadata: Metadata = { title: "Kartu nama" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function KartuPage({ searchParams }: Props) {
  const sp = await searchParams;
  const o = parseCardOptions(sp);
  const { supabase } = (await requireAdmin())!;
  const { data: priv } = await supabase.from("profile_private").select("phone").eq("id", 1).maybeSingle();
  const q = cardQuery(o);
  return (
    <>
      <h1 className="admin-title">Kartu nama</h1>
      <p className="muted" style={{ marginTop: -8, maxWidth: "62ch" }}>
        Kartu ukuran standar 85 × 55 mm dengan kode QR yang membuka portofolio Anda. Warnanya mengikuti tema situs. Nama, jabatan, dan email diambil dari
        Profil.
      </p>

      <form method="get" className="form-card kartu-opts">
        <div className="field">
          <label htmlFor="k-tujuan">Kode QR membuka</label>
          <select id="k-tujuan" name="tujuan" defaultValue={o.target}>
            {CARD_TARGETS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="k-nama">Nama</label>
          <select id="k-nama" name="nama" defaultValue={o.fullName ? "lengkap" : "pendek"}>
            <option value="lengkap">Nama dengan gelar</option>
            <option value="pendek">Nama panggilan saja</option>
          </select>
        </div>
        <label className="check">
          <input type="checkbox" name="telp" value="1" defaultChecked={o.phone} disabled={!priv?.phone} /> Tampilkan nomor telepon
          {!priv?.phone && <span className="hint"> (isi dulu di Profil → Data pribadi)</span>}
        </label>
        <div>
          <button className="btn btn-blue btn-small">Perbarui pratinjau</button>
        </div>
      </form>

      <div className="kartu-preview">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/admin/kartu/gambar?${q}`} alt="Pratinjau kartu nama bagian depan" width={1275} height={825} />
          <figcaption>Depan</figcaption>
        </figure>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/admin/kartu/gambar?${cardQuery(o, { sisi: "belakang" })}`} alt="Pratinjau kartu nama bagian belakang" width={1275} height={825} />
          <figcaption>Belakang</figcaption>
        </figure>
      </div>

      <section className="form-card" aria-labelledby="h-unduh-kartu" style={{ marginTop: 20 }}>
        <h2 id="h-unduh-kartu" className="form-card-title">
          Unduh
        </h2>
        <div className="kartu-actions">
          <a className="btn btn-primary" href={`/admin/kartu/pdf?${cardQuery(o, { format: "a4" })}`} target="_blank" rel="noopener">
            PDF cetak A4 (10 kartu)
          </a>
          <a className="btn btn-ghost" href={`/admin/kartu/pdf?${q}`} target="_blank" rel="noopener">
            PDF satu kartu (85 × 55 mm)
          </a>
          <a className="btn btn-ghost" href={`/admin/kartu/gambar?${cardQuery(o, { unduh: "1" })}`}>
            Gambar depan (PNG)
          </a>
          <a className="btn btn-ghost" href={`/admin/kartu/gambar?${cardQuery(o, { sisi: "belakang", unduh: "1" })}`}>
            Gambar belakang (PNG)
          </a>
        </div>
        <ul className="muted kartu-tips">
          <li>Cetak PDF A4 dengan skala 100% (“Ukuran sebenarnya”), bukan “Sesuaikan halaman”, lalu potong mengikuti tanda di tepi.</li>
          <li>Halaman 1 bagian depan, halaman 2 bagian belakang. Untuk bolak-balik, cetak dua sisi dengan balik di sisi panjang.</li>
          <li>Di percetakan, minta kertas art carton 260–310 gram. Gambar PNG cocok untuk dikirim lewat WhatsApp atau dipasang di status.</li>
          <li>Sebelum mencetak banyak, pindai dulu kode QR di layar dengan kamera HP untuk memastikan alamatnya benar.</li>
        </ul>
      </section>
    </>
  );
}
