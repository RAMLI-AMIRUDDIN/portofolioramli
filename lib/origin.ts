import "server-only";
import { headers } from "next/headers";
import { siteUrl } from "./format";

/**
 * Alamat situs sesuai yang sedang dibuka pengunjung (mis. https://portofolioramli.vercel.app).
 * Dipakai untuk tautan yang dibagikan, agar tetap benar walau NEXT_PUBLIC_SITE_URL keliru.
 */
export async function requestOrigin(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (!host || /^(localhost|127\.|\[::1\])/.test(host)) return siteUrl();
    const proto = h.get("x-forwarded-proto") ?? "https";
    return `${proto.split(",")[0]}://${host.split(",")[0]}`;
  } catch {
    return siteUrl();
  }
}
