import { ImageResponse } from "next/og";
import { getProfile } from "@/lib/data";
import { CARD_PX, cardData, parseCardOptions, type CardData } from "@/lib/kartu";
import { ogFonts } from "@/lib/kartu-fonts";
import { requestOrigin } from "@/lib/origin";
import { PALETTES, type Palette } from "@/lib/pdf/cv";
import { requireAdmin } from "@/lib/supabase/server";
import type { ProfilePrivate } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INK = "#202124";
const MUTED = "#5F6368";

function Mark({ pal, size }: { pal: Palette; size: number }) {
  return (
    <div style={{ display: "flex", width: size, height: size, borderRadius: size * 0.28, background: pal.accent, position: "relative" }}>
      <div style={{ position: "absolute", right: -size * 0.12, bottom: -size * 0.12, width: size * 0.42, height: size * 0.42, borderRadius: 999, background: pal.accent2 }} />
    </div>
  );
}

function Front({ d, pal }: { d: CardData; pal: Palette }) {
  const QR = 330;
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#FFFFFF", fontFamily: pal.body, color: INK }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "64px 56px 56px 72px" }}>
        <Mark pal={pal} size={44} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 36 }}>
          <div style={{ fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: d.name.length > 18 ? 58 : 74, lineHeight: 1.05, color: pal.accent }}>{d.name}</div>
          {d.degrees && <div style={{ fontSize: 30, marginTop: 8, color: MUTED, fontWeight: 600 }}>{d.degrees}</div>}
          <div style={{ fontSize: 28, marginTop: 14, fontWeight: 600, lineHeight: 1.3 }}>{d.headline}</div>
        </div>
        <div style={{ width: 84, height: 8, borderRadius: 4, background: pal.accent2, marginTop: 28, marginBottom: 26 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {d.lines.map((l) => (
            <div key={l.label} style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <div style={{ width: 172, fontSize: 19, color: MUTED, textTransform: "uppercase", letterSpacing: 1.5 }}>{l.label}</div>
              <div style={{ fontSize: 25, color: INK }}>{l.value}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 440, background: pal.accent, color: pal.onAccent }}>
        <div style={{ display: "flex", background: "#FFFFFF", borderRadius: 28, padding: 18 }}>
          <svg width={QR} height={QR} viewBox={`0 0 ${d.qr.size} ${d.qr.size}`} shapeRendering="crispEdges">
            <path d={d.qr.d} fill={pal.accent === "#1D2127" ? "#1D2127" : pal.accent} />
          </svg>
        </div>
        <div style={{ fontSize: 24, marginTop: 24, fontWeight: 600, textAlign: "center" }}>Pindai untuk melihat</div>
        <div style={{ fontSize: 24, fontWeight: 600, color: pal.accent2 }}>portofolio dan CV</div>
      </div>
    </div>
  );
}

function Back({ d, pal }: { d: CardData; pal: Palette }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: pal.accent,
        color: pal.onAccent,
        fontFamily: pal.body,
        position: "relative",
      }}
    >
      <Mark pal={{ ...pal, accent: pal.onAccent }} size={96} />
      <div style={{ fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 84, marginTop: 44, lineHeight: 1 }}>{d.name}</div>
      <div style={{ fontSize: 30, marginTop: 18, opacity: 0.9, textAlign: "center", maxWidth: 1000 }}>{d.headline}</div>
      <div style={{ fontSize: 30, marginTop: 36, color: pal.accent2, fontWeight: 600 }}>{d.urlText}</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 18, background: pal.accent2 }} />
    </div>
  );
}

export async function GET(req: Request) {
  const a = await requireAdmin();
  if (!a) return new Response("Tidak diizinkan", { status: 403 });
  const sp = new URL(req.url).searchParams;
  const o = parseCardOptions(sp);
  const [p, { data: priv }] = await Promise.all([getProfile(), a.supabase.from("profile_private").select("phone").eq("id", 1).maybeSingle()]);
  const d = cardData(p, priv as ProfilePrivate | null, await requestOrigin(), o);
  const pal = PALETTES[p.theme] ?? PALETTES.modern;
  const back = sp.get("sisi") === "belakang";
  const res = new ImageResponse(back ? <Back d={d} pal={pal} /> : <Front d={d} pal={pal} />, { width: CARD_PX.w, height: CARD_PX.h, fonts: await ogFonts() });
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "private, no-store");
  if (sp.get("unduh") === "1") headers.set("Content-Disposition", `attachment; filename="Kartu nama ${p.short_name} ${back ? "belakang" : "depan"}.png"`);
  return new Response(res.body, { status: res.status, headers });
}
