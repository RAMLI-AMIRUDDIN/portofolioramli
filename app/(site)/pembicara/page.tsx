import type { Metadata } from "next";
import { FilterableList } from "@/components/FilterableList";
import { getEntries } from "@/lib/data";

export const metadata: Metadata = { title: "Pembicara dan narasumber" };

export default async function PembicaraPage() {
  const talks = await getEntries("pembicara");
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Pembicara dan narasumber</h1>
        <p>{talks.length} kegiatan sebagai pemateri, narasumber, dan pelatih, dari kampus hingga tingkat nasional.</p>
      </header>
      <section className="section">
        <FilterableList entries={talks} mode="year" />
      </section>
    </div>
  );
}
