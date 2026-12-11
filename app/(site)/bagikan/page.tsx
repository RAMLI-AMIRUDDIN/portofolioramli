import type { Metadata } from "next";
import QRCode from "qrcode";
import { getProfile } from "@/lib/data";
import { requestOrigin } from "@/lib/origin";
import { CopyLink } from "@/components/CopyLink";
import { ProfileLinks } from "@/components/Blocks";

export const metadata: Metadata = { title: "Bagikan" };

export default async function BagikanPage() {
  const p = await getProfile();
  const url = await requestOrigin();
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#174ea6", light: "#ffffff" } });
  const wa = `https://wa.me/?text=${encodeURIComponent(`Portofolio ${p.full_name}: ${url}`)}`;
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Bagikan portofolio</h1>
        <p>Pindai kode ini, atau kirim tautannya. Kode QR bisa diunduh untuk kartu nama, slide, atau sertifikat.</p>
      </header>
      <section className="section" style={{ display: "grid", gap: 24, justifyItems: "start" }}>
        <div
          style={{ width: 240, padding: 16, background: "#fff", borderRadius: 16, border: "1px solid var(--line)" }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p style={{ fontWeight: 600, wordBreak: "break-all" }}>{url}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a className="btn btn-blue" href={wa} target="_blank" rel="noopener">
            Kirim lewat WhatsApp
          </a>
          <CopyLink url={url} />
          <a className="btn btn-ghost" href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} download="qr-portofolio.svg">
            Unduh kode QR
          </a>
        </div>
      </section>
      {(p.links ?? []).length > 0 && (
        <section className="section" aria-labelledby="h-sosmed" style={{ paddingTop: 0 }}>
          <h2 id="h-sosmed" style={{ fontSize: "1.2rem" }}>
            Ikuti juga di
          </h2>
          <ProfileLinks links={p.links} />
        </section>
      )}
    </div>
  );
}
