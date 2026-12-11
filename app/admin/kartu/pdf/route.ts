import { getProfile } from "@/lib/data";
import { cardData, parseCardOptions } from "@/lib/kartu";
import { requestOrigin } from "@/lib/origin";
import { renderCardPdf } from "@/lib/pdf/kartu";
import { requireAdmin } from "@/lib/supabase/server";
import type { ProfilePrivate } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const a = await requireAdmin();
  if (!a) return new Response("Tidak diizinkan", { status: 403 });
  const sp = new URL(req.url).searchParams;
  const o = parseCardOptions(sp);
  const format = sp.get("format") === "a4" ? "a4" : "satuan";
  const [p, { data: priv }] = await Promise.all([getProfile(), a.supabase.from("profile_private").select("phone").eq("id", 1).maybeSingle()]);
  const d = cardData(p, priv as ProfilePrivate | null, await requestOrigin(), o);
  const pdf = await renderCardPdf(d, p.theme, format);
  const name = `Kartu nama ${p.short_name}${format === "a4" ? " A4 10 kartu" : ""}.pdf`.replace(/[^\w .-]/g, "");
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}"`, "Cache-Control": "private, no-store" },
  });
}
