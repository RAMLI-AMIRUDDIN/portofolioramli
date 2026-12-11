import type { Metadata } from "next";
import { Shelf, SimpleList } from "@/components/Blocks";
import { getEntries } from "@/lib/data";

export const metadata: Metadata = { title: "Buku dan karya tulis" };

export default async function BukuPage() {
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
        <Shelf books={books} grid />
      </section>
      {other.length > 0 && (
        <section className="section" aria-labelledby="h-lain">
          <div className="section-head">
            <h2 id="h-lain">Jurnal dan esai</h2>
          </div>
          <SimpleList entries={other} />
        </section>
      )}
    </div>
  );
}
