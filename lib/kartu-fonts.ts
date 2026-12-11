import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

const dir = path.join(process.cwd(), "lib/pdf/fonts");
const FILES: { name: string; file: string; weight: 400 | 600 | 700 }[] = [
  { name: "Public Sans", file: "public-sans-latin-400-normal.woff", weight: 400 },
  { name: "Public Sans", file: "public-sans-latin-600-normal.woff", weight: 600 },
  { name: "Inter", file: "inter-latin-400-normal.woff", weight: 400 },
  { name: "Inter", file: "inter-latin-600-normal.woff", weight: 600 },
  { name: "Inter", file: "inter-latin-700-normal.woff", weight: 700 },
  { name: "Bricolage", file: "bricolage-grotesque-latin-700-normal.woff", weight: 700 },
  { name: "Newsreader", file: "newsreader-latin-600-normal.woff", weight: 600 },
];

/** Huruf untuk next/og (ImageResponse), dibaca dari berkas yang sama dengan PDF. */
export async function ogFonts() {
  return Promise.all(
    FILES.map(async (f) => ({ name: f.name, data: await readFile(path.join(dir, f.file)), weight: f.weight, style: "normal" as const }))
  );
}
