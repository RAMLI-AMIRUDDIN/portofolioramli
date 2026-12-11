import "server-only";
import { Document, Page, Path, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { CardData } from "@/lib/kartu";
import { PALETTES, type Palette } from "./cv"; // juga mendaftarkan huruf PDF
import type { ThemeName } from "@/lib/types";

/* Satuan: 1 mm = 2,8346 pt. Desain mengikuti versi PNG (1275 × 825 px) dengan skala S. */
const MM = 2.8346;
const W = 85 * MM;
const H = 55 * MM;
const S = W / 1275;
const INK = "#202124";
const MUTED = "#5F6368";

function Mark({ pal, size, color }: { pal: Palette; size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: color, position: "relative" }}>
      <View style={{ position: "absolute", right: -size * 0.12, bottom: -size * 0.12, width: size * 0.42, height: size * 0.42, borderRadius: size, backgroundColor: pal.accent2 }} />
    </View>
  );
}

function Front({ d, pal }: { d: CardData; pal: Palette }) {
  const QR = 330 * S;
  return (
    <View style={{ width: W, height: H, flexDirection: "row", backgroundColor: "#FFFFFF", fontFamily: pal.body, color: INK }}>
      <View style={{ flex: 1, paddingTop: 64 * S, paddingRight: 56 * S, paddingBottom: 56 * S, paddingLeft: 72 * S }}>
        <Mark pal={pal} size={44 * S} color={pal.accent} />
        <Text style={{ marginTop: 36 * S, fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: (d.name.length > 18 ? 58 : 74) * S, lineHeight: 1.05, color: pal.accent }}>{d.name}</Text>
        {d.degrees ? <Text style={{ fontSize: 30 * S, marginTop: 6 * S, color: MUTED, fontWeight: 600 }}>{d.degrees}</Text> : null}
        <Text style={{ fontSize: 28 * S, marginTop: 12 * S, fontWeight: 600, lineHeight: 1.3 }}>{d.headline}</Text>
        <View style={{ width: 84 * S, height: 8 * S, borderRadius: 4 * S, backgroundColor: pal.accent2, marginTop: 26 * S, marginBottom: 24 * S }} />
        {d.lines.map((l) => (
          <View key={l.label} style={{ flexDirection: "row", alignItems: "flex-end", marginBottom: 8 * S }}>
            <Text style={{ width: 172 * S, fontSize: 19 * S, color: MUTED, letterSpacing: 1.5 * S }}>{l.label.toUpperCase()}</Text>
            <Text style={{ fontSize: 25 * S, color: INK }}>{l.value}</Text>
          </View>
        ))}
      </View>
      <View style={{ width: 440 * S, backgroundColor: pal.accent, alignItems: "center", justifyContent: "center", color: pal.onAccent }}>
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 28 * S, padding: 18 * S }}>
          <Svg width={QR} height={QR} viewBox={`0 0 ${d.qr.size} ${d.qr.size}`}>
            <Path d={d.qr.d} fill={pal.accent} />
          </Svg>
        </View>
        <Text style={{ fontSize: 24 * S, marginTop: 22 * S, fontWeight: 600, textAlign: "center" }}>Pindai untuk melihat</Text>
        <Text style={{ fontSize: 24 * S, fontWeight: 600, color: pal.accent2, textAlign: "center" }}>portofolio dan CV</Text>
      </View>
    </View>
  );
}

function Back({ d, pal }: { d: CardData; pal: Palette }) {
  return (
    <View style={{ width: W, height: H, backgroundColor: pal.accent, alignItems: "center", justifyContent: "center", color: pal.onAccent, fontFamily: pal.body, position: "relative" }}>
      <Mark pal={pal} size={96 * S} color={pal.onAccent} />
      <Text style={{ fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 84 * S, marginTop: 40 * S, lineHeight: 1 }}>{d.name}</Text>
      <Text style={{ fontSize: 30 * S, marginTop: 16 * S, textAlign: "center", maxWidth: 1000 * S }}>{d.headline}</Text>
      <Text style={{ fontSize: 30 * S, marginTop: 32 * S, color: pal.accent2, fontWeight: 600 }}>{d.urlText}</Text>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 18 * S, backgroundColor: pal.accent2 }} />
    </View>
  );
}

/* Lembar A4: 2 kolom × 5 baris kartu, dengan tanda potong di luar area kartu. */
const A4 = { w: 595.28, h: 841.89 };
const COLS = 2;
const ROWS = 5;
const X0 = (A4.w - COLS * W) / 2;
const Y0 = (A4.h - ROWS * H) / 2;

function CropMarks() {
  // Garis tipis biasa (bukan SVG selebar halaman, yang membuat react-pdf menambah halaman)
  const len = 9;
  const gap = 3;
  const t = 0.4;
  const xs = Array.from({ length: COLS + 1 }, (_, i) => X0 + i * W);
  const ys = Array.from({ length: ROWS + 1 }, (_, i) => Y0 + i * H);
  const line = (k: string, left: number, top: number, width: number, height: number) => (
    <View key={k} style={{ position: "absolute", left, top, width, height, backgroundColor: "#000000" }} />
  );
  return (
    <>
      {xs.map((x) => line(`t${x}`, x - t / 2, Y0 - gap - len, t, len))}
      {xs.map((x) => line(`b${x}`, x - t / 2, Y0 + ROWS * H + gap, t, len))}
      {ys.map((y) => line(`l${y}`, X0 - gap - len, y - t / 2, len, t))}
      {ys.map((y) => line(`r${y}`, X0 + COLS * W + gap, y - t / 2, len, t))}
    </>
  );
}

function Sheet({ children }: { children: (i: number) => React.ReactNode }) {
  return (
    <Page size="A4" style={{ position: "relative" }}>
      <CropMarks />
      {Array.from({ length: COLS * ROWS }, (_, i) => (
        <View key={i} style={{ position: "absolute", left: X0 + (i % COLS) * W, top: Y0 + Math.floor(i / COLS) * H }}>
          {children(i)}
        </View>
      ))}
    </Page>
  );
}

export async function renderCardPdf(d: CardData, theme: ThemeName, format: "satuan" | "a4"): Promise<Buffer> {
  const pal = PALETTES[theme] ?? PALETTES.modern;
  const doc =
    format === "a4" ? (
      <Document title={`Kartu nama ${d.name} (A4, 10 kartu)`} author={d.name} language="id">
        <Sheet>{() => <Front d={d} pal={pal} />}</Sheet>
        <Sheet>{() => <Back d={d} pal={pal} />}</Sheet>
      </Document>
    ) : (
      <Document title={`Kartu nama ${d.name}`} author={d.name} language="id">
        <Page size={[W, H]}>
          <Front d={d} pal={pal} />
        </Page>
        <Page size={[W, H]}>
          <Back d={d} pal={pal} />
        </Page>
      </Document>
    );
  return renderToBuffer(doc);
}
