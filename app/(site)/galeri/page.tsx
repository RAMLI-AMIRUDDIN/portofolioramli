import type { Metadata } from "next";
import Link from "next/link";
import { Gallery } from "@/components/Gallery";
import { getEntries } from "@/lib/data";
import { collectPhotos, kindName } from "@/lib/gallery";
import type { EntryKind } from "@/lib/types";

export const metadata: Metadata = { title: "Galeri kegiatan", description: "Foto-foto kegiatan, pelatihan, dan karya." };

const PER_PAGE = 48;

type Props = { searchParams: Promise<{ tahun?: string; jenis?: string; n?: string }> };

export default async function GaleriPage({ searchParams }: Props) {
  const { tahun, jenis, n } = await searchParams;
  const all = collectPhotos(await getEntries());
  const years = [...new Set(all.map((p) => p.year).filter((y): y is number => !!y))].sort((a, b) => b - a);
  const kinds = [...new Set(all.map((p) => p.kind))] as EntryKind[];
  const list = all.filter((p) => (!tahun || String(p.year) === tahun) && (!jenis || p.kind === jenis));
  const limit = Math.min(Math.max(Number(n) || PER_PAGE, PER_PAGE), 2000);
  const shown = list.slice(0, limit);
  const href = (q: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    const v = { tahun, jenis, ...q };
    for (const [k, val] of Object.entries(v)) if (val) sp.set(k, val);
    const s = sp.toString();
    return s ? `/galeri?${s}` : "/galeri";
  };

  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Galeri kegiatan</h1>
        <p>
          {all.length
            ? `${all.length} foto dari ${new Set(all.map((p) => p.href)).size} kegiatan. Ketuk foto untuk memperbesar.`
            : "Foto kegiatan akan tampil di sini."}
        </p>
      </header>

      {years.length > 1 && (
        <div className="filters" role="group" aria-label="Saring tahun">
          <Link href={href({ tahun: undefined, n: undefined })} className="filter" aria-current={!tahun ? "page" : undefined} scroll={false}>
            Semua tahun
          </Link>
          {years.map((y) => (
            <Link key={y} href={href({ tahun: String(y), n: undefined })} className="filter" aria-current={tahun === String(y) ? "page" : undefined} scroll={false}>
              {y}
            </Link>
          ))}
        </div>
      )}
      {kinds.length > 1 && (
        <div className="filters" role="group" aria-label="Saring jenis kegiatan" style={{ marginTop: -12 }}>
          <Link href={href({ jenis: undefined, n: undefined })} className="filter" aria-current={!jenis ? "page" : undefined} scroll={false}>
            Semua jenis
          </Link>
          {kinds.map((k) => (
            <Link key={k} href={href({ jenis: k, n: undefined })} className="filter" aria-current={jenis === k ? "page" : undefined} scroll={false}>
              {kindName(k)}
            </Link>
          ))}
        </div>
      )}

      {shown.length ? (
        <Gallery key={`${tahun}-${jenis}`} items={shown} title="Galeri kegiatan" album />
      ) : (
        <p className="muted">{all.length ? "Tidak ada foto untuk pilihan ini." : "Belum ada foto."}</p>
      )}
      {list.length > shown.length && (
        <p style={{ textAlign: "center" }}>
          <Link className="btn btn-ghost" href={href({ n: String(limit + PER_PAGE) })} scroll={false}>
            Tampilkan lebih banyak ({list.length - shown.length} lagi)
          </Link>
        </p>
      )}
      <div style={{ height: 48 }} />
    </div>
  );
}
