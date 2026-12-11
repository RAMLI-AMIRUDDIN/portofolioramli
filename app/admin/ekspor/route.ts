import { requireAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Cadangan seluruh data (termasuk data pribadi) sebagai JSON.
export async function GET() {
  const a = await requireAdmin();
  if (!a) return new Response("Tidak diizinkan", { status: 403 });
  const tables = ["profile", "profile_private", "entries", "media", "cv_versions", "invitations", "share_links", "cv_downloads"] as const;
  const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
  for (const t of tables) {
    const { data, error } = await a.supabase.from(t).select("*");
    if (error) return new Response(`Gagal membaca ${t}: ${error.message}`, { status: 500 });
    out[t] = data;
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="cadangan-portofolio-${day}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
