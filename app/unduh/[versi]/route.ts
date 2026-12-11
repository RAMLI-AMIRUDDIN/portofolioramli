import { filterForVersion, getCvVersions, getEntries, getProfile } from "@/lib/data";
import { renderCvPdf } from "@/lib/pdf/cv";

export const runtime = "nodejs";
export const revalidate = 300;

export async function GET(_req: Request, ctx: { params: Promise<{ versi: string }> }) {
  const { versi } = await ctx.params;
  const [profile, all, versions] = await Promise.all([getProfile(), getEntries(), getCvVersions()]);
  const version = versions.find((v) => v.slug === versi);
  if (!version) return new Response("Versi CV tidak ditemukan.", { status: 404 });
  const pdf = await renderCvPdf({ profile, entries: filterForVersion(all, version), version });
  const file = `CV ${profile.short_name} ${version.name}.pdf`.replace(/[^\w .-]/g, "");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file}"`,
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400",
    },
  });
}
