import type { MetadataRoute } from "next";
import { getEntries } from "@/lib/data";
import { siteUrl } from "@/lib/format";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/pencapaian", "/buku", "/pembicara", "/galeri", "/media", "/cv", "/bagikan"].map((p) => ({ url: `${base}${p}` }));
  const entries = (await getEntries()).filter((e) => !e.id.startsWith("seed-")).map((e) => ({ url: `${base}/entri/${e.id}` }));
  return [...pages, ...entries];
}
