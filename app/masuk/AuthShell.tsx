import Link from "next/link";
import type { ReactNode } from "react";

/** Kerangka halaman masuk: panel identitas (kiri/atas) + kartu formulir. */
export function AuthShell({
  name,
  headline,
  photo,
  children,
}: {
  name: string;
  headline: string;
  photo: string | null;
  children: ReactNode;
}) {
  return (
    <div className="auth">
      <aside className="auth-brand" aria-label="Tentang panel ini">
        <Link href="/" className="auth-home">
          <span className="brand-mark" aria-hidden="true" />
          <span>Portofolio {name}</span>
        </Link>
        <div className="auth-brand-body">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="auth-photo" src={photo} alt="" width={88} height={88} />
          )}
          <p className="auth-kicker">Panel kelola</p>
          <h2 className="auth-brand-title">Kelola portofolio dan CV Anda di satu tempat.</h2>
          <ul className="auth-points">
            <li>Tambah kegiatan, buku, paten, dan foto</li>
            <li>Unduh CV PDF dan kartu nama ber-QR</li>
            <li>Pantau unduhan, undangan, dan testimoni</li>
          </ul>
        </div>
        <p className="auth-brand-foot">{headline}</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">{children}</div>
        <p className="auth-back">
          <Link href="/">← Kembali ke situs</Link>
        </p>
      </main>
    </div>
  );
}
