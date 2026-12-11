import { filterForVersion } from "@/lib/data";
import { cvFileName, renderCvPdf } from "@/lib/pdf/cv";
import { requestOrigin } from "@/lib/origin";
import { hasSupabase, publicClient } from "@/lib/supabase/server";
import { parseCvStyle, type CvVersion, type Entry, type Profile, type ProfilePrivate } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const notFound = () =>
  new Response(
    "Tautan CV ini tidak berlaku: mungkin sudah kedaluwarsa, dicabut, atau salah ketik. Mintalah tautan baru kepada pemiliknya.",
    { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } }
  );

// CV lewat tautan rahasia. Isi ditentukan oleh fungsi database shared_cv (memeriksa token & masa berlaku).
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!hasSupabase || !/^[a-f0-9]{32,}$/.test(token)) return notFound();
  const { data, error } = await publicClient().rpc("shared_cv", { p_token: token });
  if (error || !data) return notFound();
  const d = data as { label: string; style?: string; version: CvVersion | null; profile: Profile; private: ProfilePrivate | null; entries: Entry[] };
  const style = parseCvStyle(new URL(_req.url).searchParams.get("gaya") ?? d.style);
  const pdf = await renderCvPdf({
    site: await requestOrigin(),
    profile: d.profile,
    entries: filterForVersion(d.entries, d.version ?? undefined),
    version: d.version ?? undefined,
    privateInfo: d.private,
    style,
  });
  const file = cvFileName(d.profile.short_name, d.version?.name, style);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
