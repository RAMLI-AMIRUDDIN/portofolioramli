import type { Metadata } from "next";
import { getProfile } from "@/lib/data";
import { AuthShell } from "../AuthShell";
import { NewPasswordForm } from "./NewPasswordForm";

export const metadata: Metadata = { title: "Buat kata sandi baru", robots: { index: false } };

export default async function SandiBaruPage() {
  const p = await getProfile();
  return (
    <AuthShell name={p.short_name} headline={p.headline} photo={p.photo_url ?? null}>
      <span className="brand-mark auth-card-mark" aria-hidden="true" />
      <h1 className="auth-title">Buat kata sandi baru</h1>
      <NewPasswordForm />
    </AuthShell>
  );
}
