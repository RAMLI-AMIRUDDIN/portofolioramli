import { timingSafeEqual } from "node:crypto";
import { secretClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function tokenOk(given: string | null) {
  const want = process.env.DRIVE_TOKEN;
  if (!want || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Cadangan seluruh data sebagai JSON, diambil oleh Apps Script setiap minggu lalu disimpan di Google Drive.
 * Dilindungi DRIVE_TOKEN (header x-token).
 */
export async function GET(req: Request) {
  if (!tokenOk(req.headers.get("x-token"))) return new Response("Tidak diizinkan", { status: 403 });
  const db = secretClient();
  if (!db) return new Response("SUPABASE_SECRET_KEY belum diisi di Vercel.", { status: 503 });

  const tables = ["profile", "profile_private", "entries", "media", "cv_versions", "invitations", "share_links", "cv_downloads", "testimonial_links"] as const;
  const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
  for (const t of tables) {
    const { data, error } = await db.from(t).select("*");
    if (error) return new Response(`Gagal membaca ${t}: ${error.message}`, { status: 500 });
    out[t] = data;
  }
  return new Response(JSON.stringify(out, null, 2), {
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
