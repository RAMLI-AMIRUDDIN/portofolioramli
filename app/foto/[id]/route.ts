import { driveGet, isDriveId } from "@/lib/drive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Menampilkan foto dari Google Drive. Isi berkas tidak pernah berubah (berkas baru = ID baru),
// jadi hasilnya disimpan lama di cache server Vercel dan browser.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isDriveId(id)) return new Response("Foto tidak ditemukan.", { status: 404 });
  const file = await driveGet(id);
  if (!file) {
    return new Response("Foto tidak ditemukan.", { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } });
  }
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mimeType || "image/webp",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
