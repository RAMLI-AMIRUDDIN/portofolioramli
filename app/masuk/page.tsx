import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/data";
import { hasSupabase, requireAdmin } from "@/lib/supabase/server";
import { AuthShell } from "./AuthShell";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ galat?: string; sandi?: string }> }) {
  const { galat, sandi } = await searchParams;
  if (!galat && (await requireAdmin())) redirect("/admin");
  const p = await getProfile();
  return (
    <AuthShell name={p.short_name} headline={p.headline} photo={p.photo_url ?? null}>
      <span className="brand-mark auth-card-mark" aria-hidden="true" />
      <h1 className="auth-title">Masuk ke panel kelola</h1>
      <p className="auth-sub">Gunakan email dan kata sandi pengelola.</p>
      {galat && (
        <p className="auth-alert" role="alert">
          Sesi berakhir atau akun ini bukan pengelola. Silakan masuk lagi.
        </p>
      )}
      {sandi === "baru" && (
        <p className="auth-alert is-ok" role="status">
          Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.
        </p>
      )}
      {hasSupabase ? <LoginForm /> : <p className="auth-alert">Panel kelola aktif setelah database tersambung.</p>}
    </AuthShell>
  );
}
