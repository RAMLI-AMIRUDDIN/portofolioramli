import type { Metadata } from "next";
import Link from "next/link";
import { MediaList } from "@/components/MediaList";
import { getEntries } from "@/lib/data";

export const metadata: Metadata = { title: "Media dan liputan", description: "Liputan berita, video, podcast, dan wawancara." };

type Props = { searchParams: Promise<{ jenis?: string }> };

export default async function MediaPage({ searchParams }: Props) {
  const { jenis } = await searchParams;
  const all = await getEntries("media");
  const cats = [...new Set(all.map((e) => e.category).filter(Boolean))] as string[];
  const list = jenis ? all.filter((e) => e.category === jenis) : all;
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Media dan liputan</h1>
        <p>Video, berita, podcast, dan wawancara tentang kegiatan dan karya.</p>
      </header>
      {cats.length > 1 && (
        <div className="filters" role="group" aria-label="Saring jenis media">
          <Link href="/media" className="filter" aria-current={!jenis ? "page" : undefined} scroll={false}>
            Semua ({all.length})
          </Link>
          {cats.map((c) => (
            <Link key={c} href={`/media?jenis=${encodeURIComponent(c)}`} className="filter" aria-current={jenis === c ? "page" : undefined} scroll={false}>
              {c} ({all.filter((e) => e.category === c).length})
            </Link>
          ))}
        </div>
      )}
      {list.length ? <MediaList entries={list} /> : <p className="muted">Belum ada liputan media.</p>}
      <div style={{ height: 48 }} />
    </div>
  );
}
