import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import { redirect } from "next/navigation";
import { hasSupabase, requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  if (!galat && (await requireAdmin())) redirect("/admin");
  return (
    <main className="wrap" style={{ maxWidth: 460, padding: "72px 20px" }}>
      <h1 style={{ fontSize: "2rem" }}>Masuk ke panel kelola</h1>
      <p className="muted" style={{ marginTop: 10 }}>
        Masuk dengan email dan kata sandi pengelola.
      </p>
      {galat && <p className="notice error">Sesi berakhir atau akun ini bukan pengelola. Silakan masuk lagi.</p>}
      {hasSupabase ? <LoginForm /> : <p className="notice">Panel kelola aktif setelah database tersambung.</p>}
    </main>
  );
}
