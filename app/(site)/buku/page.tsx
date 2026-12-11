import type { Metadata } from "next";
import Link from "next/link";
import { Shelf, SimpleList, WritingCards } from "@/components/Blocks";
import { AutoSlider } from "@/components/AutoSlider";
import { getEntries } from "@/lib/data";

export const metadata: Metadata = { title: "Buku dan karya tulis" };

type Props = { searchParams: Promise<{ tampilan?: string }> };

export default async function BukuPage({ searchParams }: Props) {
  const asGrid = (await searchParams).tampilan === "kisi";
  const all = await getEntries("publikasi");
  const books = all.filter((e) => e.category === "Buku" || e.category === "Editor");
  const other = all.filter((e) => !(e.category === "Buku" || e.category === "Editor"));
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Buku dan karya tulis</h1>
        <p>
          {books.length} buku sebagai penulis atau editor, ditambah {other.length} jurnal dan esai.
        </p>
      </header>
      <section className="section" aria-label="Buku">
        <p className="view-switch">
          {asGrid ? <Link href="/buku">Tampilkan sebagai slider</Link> : <Link href="/buku?tampilan=kisi">Tampilkan semua sekaligus</Link>}
        </p>
        {asGrid ? (
          <Shelf books={books} grid />
        ) : (
          <AutoSlider label="Buku">
            <Shelf books={books} />
          </AutoSlider>
        )}
      </section>
      {other.length > 0 && (
        <section className="section" aria-labelledby="h-lain">
          <div className="section-head">
            <h2 id="h-lain">Jurnal dan esai</h2>
          </div>
          {asGrid ? (
            <SimpleList entries={other} />
          ) : (
            <AutoSlider label="Jurnal dan esai" interval={4500}>
              <WritingCards entries={other} />
            </AutoSlider>
          )}
        </section>
      )}
    </div>
  );
}
