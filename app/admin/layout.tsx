import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Kelola", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/masuk?galat=1");
  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <Link href="/admin" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            Kelola
          </Link>
          <nav className="admin-nav" aria-label="Menu kelola">
            <Link href="/admin/profil">Profil</Link>
            <Link href="/admin/profil#kata-sandi">Kata sandi</Link>
            <Link href="/admin/tautan">Tautan CV</Link>
            <Link href="/admin/undangan">Undangan</Link>
            <Link href="/" target="_blank">
              Lihat situs
            </Link>
          </nav>
          <form action={signOut}>
            <button className="btn btn-ghost btn-small">Keluar</button>
          </form>
        </div>
      </header>
      <main className="wrap" style={{ padding: "28px 20px 80px" }}>
        {children}
      </main>
    </>
  );
}
