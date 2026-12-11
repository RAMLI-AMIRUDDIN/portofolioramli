import { driveGet, isDriveId } from "@/lib/drive";
import { hasSupabase, publicClient, requireAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png"];

const notFound = () => new Response("Foto tidak ditemukan.", { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } });

/** Apakah ID Drive ini tercatat sebagai foto yang boleh dilihat publik (foto entri terbit, sampul, atau foto profil)? */
async function isPublicPhoto(path: string) {
  const db = publicClient();
  const [m, c, p, x] = await Promise.all([
    db.from("media").select("id").eq("storage_path", path).limit(1),
    db.from("entries").select("id").eq("cover_path", path).limit(1),
    db.from("profile").select("id").or(`photo_path.eq.${path},photo_jpg_path.eq.${path}`).limit(1),
    // jsonb: kirim sebagai teks JSON. Bila diberi array, supabase-js membentuk literal array Postgres
    // ("{[object Object]}") sehingga kueri gagal dan foto tambahan selalu ditolak.
    db.from("profile").select("id").contains("photo_extra", JSON.stringify([{ path }])).limit(1),
  ]);
  return !!(m.data?.length || c.data?.length || p.data?.length || x.data?.length);
}

async function isAdminPhoto(path: string) {
  const a = await requireAdmin();
  if (!a) return false;
  const [m, c, x] = await Promise.all([
    a.supabase.from("media").select("id").eq("storage_path", path).limit(1),
    a.supabase.from("entries").select("id").eq("cover_path", path).limit(1),
    a.supabase.from("profile").select("id").contains("photo_extra", JSON.stringify([{ path }])).limit(1),
  ]);
  return !!(m.data?.length || c.data?.length || x.data?.length);
}

// Menampilkan foto dari Google Drive, hanya untuk ID yang tercatat di database
// (bukan sembarang berkas yang bisa dibaca Apps Script). Isi berkas tidak pernah berubah
// (berkas baru = ID baru), jadi foto publik disimpan lama di cache Vercel dan browser.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isDriveId(id) || !hasSupabase) return notFound();
  const path = `drive:${id}`;
  const isPublic = await isPublicPhoto(path);
  if (!isPublic && !(await isAdminPhoto(path))) return notFound();
  const file = await driveGet(id);
  if (!file || !IMAGE_TYPES.includes(file.mimeType)) return notFound();
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": isPublic ? "public, max-age=31536000, s-maxage=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
