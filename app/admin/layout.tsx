import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Kelola", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/masuk?galat=1");
  return (
    <div className="admin">
      <header className="site-header admin-header">
        <div className="wrap">
          <Link href="/admin" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            Kelola
          </Link>
          <nav className="admin-nav" aria-label="Menu kelola">
            <AdminNav />
          </nav>
          <Link href="/" target="_blank" className="btn btn-ghost btn-small">
            Lihat situs
          </Link>
          <form action={signOut}>
            <button className="btn btn-ghost btn-small">Keluar</button>
          </form>
        </div>
      </header>
      <main className="wrap admin-main">{children}</main>
      <nav className="admin-tabbar" aria-label="Menu kelola (ponsel)">
        <AdminNav mobile />
      </nav>
    </div>
  );
}
