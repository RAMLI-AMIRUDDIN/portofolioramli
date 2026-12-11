import type { Metadata } from "next";
import { FilterableList } from "@/components/FilterableList";
import { getEntries } from "@/lib/data";

export const metadata: Metadata = { title: "Pencapaian" };

export default async function PencapaianPage() {
  const all = (await getEntries()).filter((e) => e.kind !== "keahlian" && e.kind !== "testimoni");
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Pencapaian</h1>
        <p>Seluruh riwayat dan karya. Pilih kategori untuk menyaring.</p>
      </header>
      <section className="section">
        <FilterableList entries={all} mode="kind" />
      </section>
    </div>
  );
}
