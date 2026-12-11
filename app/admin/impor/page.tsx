import type { Metadata } from "next";
import { requireAdmin } from "@/lib/supabase/server";
import { ImportTool } from "@/components/admin/ImportTool";
import { importEntries } from "../actions";

export const metadata: Metadata = { title: "Impor entri" };

export default async function ImporPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const { data } = await supabase.from("entries").select("title");
  const existing = (data ?? []).map((r: { title: string }) => r.title);
  return (
    <>
      <h1 className="admin-title">Impor banyak entri</h1>
      <p className="muted" style={{ marginTop: -8, maxWidth: "65ch" }}>
        Tempel teks CV atau tabel dari Excel. Periksa pratinjaunya, lalu simpan. Semua entri masuk sebagai <strong>draf</strong>, jadi belum tampil di situs
        sampai Anda terbitkan.
      </p>
      {galat && (
        <p className="notice error" role="alert">
          {galat}
        </p>
      )}
      <ImportTool existing={existing} action={importEntries} />
    </>
  );
}
