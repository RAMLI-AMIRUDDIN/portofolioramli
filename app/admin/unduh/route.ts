import { filterForVersion } from "@/lib/data";
import { cvFileName, renderCvPdf } from "@/lib/pdf/cv";
import { requestOrigin } from "@/lib/origin";
import { storageUrl } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/server";
import { parseCvStyle, type CvVersion, type Entry, type Profile, type ProfilePrivate } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// CV untuk keperluan administrasi: entri publik + "dibagikan" dan data pribadi.
export async function GET(req: Request) {
  const a = await requireAdmin();
  if (!a) return new Response("Tidak diizinkan", { status: 403 });
  const q = new URL(req.url).searchParams;
  const versi = q.get("versi") ?? "lengkap";
  const style = parseCvStyle(q.get("gaya"));
  const [{ data: p }, { data: pv }, { data: entries }, { data: versions }] = await Promise.all([
    a.supabase.from("profile").select("*").eq("id", 1).single(),
    a.supabase.from("profile_private").select("*").eq("id", 1).maybeSingle(),
    a.supabase.from("entries").select("*").eq("status", "published").in("visibility", ["publik", "dibagikan"]),
    a.supabase.from("cv_versions").select("*"),
  ]);
  const version = (versions as CvVersion[]).find((v) => v.slug === versi);
  const sorted = ((entries ?? []) as Entry[]).sort(
    (x, y) => Number(y.is_current) - Number(x.is_current) || (y.start_date ?? "").localeCompare(x.start_date ?? "")
  );
  const pdf = await renderCvPdf({
    site: await requestOrigin(),
    profile: { ...(p as Profile), photo_url: storageUrl(p?.photo_path) },
    entries: filterForVersion(sorted, version),
    version,
    privateInfo: pv as ProfilePrivate | null,
    style,
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cvFileName((p as Profile).short_name, version?.name, style, " privat")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
