import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import { hasSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  return (
    <main className="wrap" style={{ maxWidth: 460, padding: "72px 20px" }}>
      <h1 style={{ fontSize: "2rem" }}>Masuk ke panel kelola</h1>
      <p className="muted" style={{ marginTop: 10 }}>
        Masukkan email Anda. Tautan masuk akan dikirim ke email tersebut, tanpa kata sandi.
      </p>
      {galat && <p className="notice error">Tautan masuk tidak berlaku lagi atau akun ini bukan pengelola. Minta tautan baru.</p>}
      {hasSupabase ? <LoginForm /> : <p className="notice">Panel kelola aktif setelah database tersambung.</p>}
    </main>
  );
}
