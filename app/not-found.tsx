import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap" style={{ padding: "96px 20px", maxWidth: 640 }}>
      <p className="muted" style={{ fontWeight: 600 }}>Halaman tidak ditemukan</p>
      <h1 style={{ fontSize: "clamp(2rem,6vw,3rem)", margin: "8px 0 16px" }}>Halaman ini tidak ada atau sudah dipindahkan.</h1>
      <p className="muted">Coba mulai lagi dari beranda, atau lihat daftar pencapaian.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
        <Link href="/" className="btn btn-blue">
          Ke beranda
        </Link>
        <Link href="/pencapaian" className="btn btn-ghost">
          Lihat pencapaian
        </Link>
      </div>
    </main>
  );
}
