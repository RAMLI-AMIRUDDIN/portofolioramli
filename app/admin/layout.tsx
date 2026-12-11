import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/data";
import { requireAdmin } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Kelola", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/masuk?galat=1");
  const { supabase } = admin;
  const [p, inv, ts] = await Promise.all([
    getProfile(),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("status", "baru"),
    supabase.from("entries").select("id", { count: "exact", head: true }).eq("kind", "testimoni").eq("status", "draft"),
  ]);
  return (
    <>
      <AdminShell name={p.short_name} photo={p.photo_url ?? null} badges={{ undangan: inv.count ?? 0, testimoni: ts.count ?? 0 }} signOut={signOut}>
        {children}
      </AdminShell>
      <nav className="admin-tabbar" aria-label="Menu kelola (ponsel)">
        <AdminNav mobile />
      </nav>
    </>
  );
}
