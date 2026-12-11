import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { countSummary, getEntries, getProfile } from "@/lib/data";

export const runtime = "nodejs";
export const alt = "Portofolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OgImage() {
  const [p, all] = await Promise.all([getProfile(), getEntries()]);
  const stats = countSummary(all);
  const font = await readFile(path.join(process.cwd(), "lib/pdf/fonts/bricolage-grotesque-latin-700-normal.woff"));
  const [name, ...deg] = p.full_name.split(",");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#174EA6", color: "#fff", padding: 72, fontFamily: "Bricolage", position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", maxWidth: 900 }}>
          <div style={{ fontSize: 104, lineHeight: 1 }}>{name}</div>
          <div style={{ fontSize: 40, color: "#FBBC04", marginTop: 16 }}>{deg.join(",").trim()}</div>
          <div style={{ fontSize: 36, marginTop: 36, opacity: 0.92 }}>{p.headline}</div>
          <div style={{ fontSize: 28, marginTop: 20, opacity: 0.75 }}>
            {`${stats.books} buku, ${stats.talks} kegiatan sebagai narasumber`}
          </div>
        </div>
        <div style={{ position: "absolute", right: 72, bottom: 72, width: 120, height: 120, borderRadius: 999, background: "#FBBC04" }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Bricolage", data: font, weight: 700, style: "normal" }] }
  );
}
