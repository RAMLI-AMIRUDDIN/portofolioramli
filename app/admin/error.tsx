"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ maxWidth: 560, padding: "40px 0" }}>
      <h1 style={{ fontSize: "1.8rem", marginBottom: 12 }}>Ada yang belum berhasil</h1>
      <p className="muted">
        Perubahan terakhir mungkin belum tersimpan. Periksa sambungan internet, lalu coba lagi. Bila terus terjadi, keluar lalu
        masuk kembali.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
        <button className="btn btn-blue" onClick={() => reset()}>
          Coba lagi
        </button>
        <a className="btn btn-ghost" href="/admin">
          Kembali ke daftar entri
        </a>
      </div>
    </div>
  );
}
