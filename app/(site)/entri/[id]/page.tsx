import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/Blocks";
import { getEntry } from "@/lib/data";
import { evidenceHref, formatRange } from "@/lib/format";
import { requestOrigin } from "@/lib/origin";
import { CopyLink } from "@/components/CopyLink";
import { Gallery } from "@/components/Gallery";
import { YouTube } from "@/components/YouTube";
import { youtubeId, youtubeStart } from "@/lib/embed";
import { KIND_LABEL } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEntry((await params).id);
  if (!e) return {};
  return {
    title: e.title,
    description: e.description?.slice(0, 200) ?? `${KIND_LABEL[e.kind]}: ${e.title}`,
    openGraph: e.media?.[0]?.url ? { images: [{ url: e.media[0].url }] } : undefined,
  };
}

export default async function EntryPage({ params }: Props) {
  const e = await getEntry((await params).id);
  if (!e) notFound();
  const site = await requestOrigin();
  const facts: [string, string | null][] = [
    ["Waktu", formatRange(e) || null],
    [e.kind === "publikasi" ? "Penerbit" : "Lembaga", e.kind === "publikasi" ? e.publisher : e.institution],
    ["Kategori", e.category],
    ["Tingkat", e.level],
    ["ISBN", e.isbn],
    [e.category ? `Nomor ${e.category.toLowerCase()}` : "Nomor pendaftaran", e.doc_number ?? null],
    ["Status", e.pub_status === "proses" ? "Dalam proses terbit" : null],
  ];
  return (
    <div className="wrap">
      <header className="page-head">
        <p style={{ margin: 0 }}>
          <Link href="/pencapaian">Pencapaian</Link> / {KIND_LABEL[e.kind]}
        </p>
        <h1 style={{ marginTop: 10 }}>{e.title}</h1>
      </header>
      <div className="detail">
        <div>
          {e.kind === "publikasi" && (
            <div style={{ maxWidth: 220, marginBottom: 20 }}>
              <BookCover e={e} i={0} />
            </div>
          )}
          {(() => {
            const yt = youtubeId(e.url);
            return yt ? (
              <div className="detail-video">
                <YouTube id={yt} title={e.title} start={youtubeStart(e.url)} />
              </div>
            ) : null;
          })()}
          {e.description && e.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
          {e.media && e.media.length > 0 && (
            <Gallery
              title={e.title}
              items={e.media
                .filter((m) => m.url)
                .map((m) => ({ id: m.id, url: m.url!, caption: m.caption, width: m.width, height: m.height }))}
            />
          )}
        </div>
        <aside className="facts-box">
          <dl>
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          <div style={{ display: "grid", gap: 10, marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
            <a
              className="btn btn-blue btn-small"
              href={`https://wa.me/?text=${encodeURIComponent(`${e.title}: ${site}/entri/${e.id}`)}`}
              target="_blank"
              rel="noopener"
            >
              Bagikan lewat WhatsApp
            </a>
            <CopyLink url={`${site}/entri/${e.id}`} />
          </div>
          {(e.evidence_url || e.url) && (
            <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
              {e.evidence_url && (
                <a className="evidence" href={evidenceHref(e.evidence_url) ?? "#"} target="_blank" rel="noopener">
                  Lihat bukti
                </a>
              )}
              {e.url && (
                <a className="evidence" href={e.url} target="_blank" rel="noopener">
                  Kunjungi tautan
                </a>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
