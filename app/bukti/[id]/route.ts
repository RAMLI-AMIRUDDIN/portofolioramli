import { driveGet, isDriveId } from "@/lib/drive";
import { hasSupabase, publicClient, requireAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const notFound = () =>
  new Response("Berkas bukti tidak ditemukan.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });

/**
 * Menampilkan berkas bukti (sertifikat, SK, piagam) yang diunggah ke Drive.
 * Hanya berkas yang tercatat sebagai bukti entri terbit yang bisa dibuka publik;
 * pengelola yang masuk juga bisa membuka bukti entri draf.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!hasSupabase || !isDriveId(id)) return notFound();
  const path = `drive:${id}`;
  let title: string | null = null;
  let isPublic = false;
  const pub = await publicClient().from("entries").select("title, visibility").eq("evidence_url", path).limit(1).maybeSingle();
  if (pub.data) {
    title = pub.data.title;
    isPublic = pub.data.visibility === "publik";
  } else {
    const a = await requireAdmin();
    if (!a) return notFound();
    const { data } = await a.supabase.from("entries").select("title").eq("evidence_url", path).limit(1).maybeSingle();
    if (!data) return notFound();
    title = data.title;
  }
  const file = await driveGet(id);
  if (!file || !TYPES.includes(file.mimeType)) return notFound();
  const ext = file.mimeType === "application/pdf" ? "pdf" : file.mimeType.split("/")[1].replace("jpeg", "jpg");
  const name = `Bukti ${title ?? ""}`.replace(/[^\w .()-]/g, "").replace(/\s+/g, " ").trim().slice(0, 90) || "Bukti";
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `inline; filename="${name}.${ext}"`,
      "Cache-Control": isPublic ? "public, max-age=86400, s-maxage=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
