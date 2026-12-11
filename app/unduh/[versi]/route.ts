import { filterForVersion, getCvVersions, getEntries, getProfile } from "@/lib/data";
import { cvFileName, renderCvPdf } from "@/lib/pdf/cv";
import { parseCvStyle } from "@/lib/types";
import { requestOrigin } from "@/lib/origin";
import { hasSupabase, publicClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ versi: string }> }) {
  const { versi } = await ctx.params;
  const [profile, all, versions] = await Promise.all([getProfile(), getEntries(), getCvVersions()]);
  const version = versions.find((v) => v.slug === versi);
  if (!version) return new Response("Versi CV tidak ditemukan.", { status: 404 });
  const ua = _req.headers.get("user-agent") ?? "";
  const isBot = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview/i.test(ua);
  const style = parseCvStyle(new URL(_req.url).searchParams.get("gaya"));
  if (hasSupabase && !isBot) {
    // Hitung unduhan; kegagalan pencatatan tidak menghalangi unduhan
    await publicClient().from("cv_downloads").insert({ version_slug: version.slug, style }).then(() => null, () => null);
  }
  const pdf = await renderCvPdf({
    site: await requestOrigin(), profile, entries: filterForVersion(all, version), version, style });
  const file = cvFileName(profile.short_name, version.name, style);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
