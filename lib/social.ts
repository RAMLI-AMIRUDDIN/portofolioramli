/* Media sosial dan profil akademik. Disimpan di profile.links sebagai { label, url }. */

export interface Platform {
  key: string;
  label: string;
  /** Bentuk tautan dari nama pengguna */
  build: (u: string) => string;
  /** Host yang dikenali saat pengguna menempel tautan lengkap */
  hosts: string[];
  placeholder: string;
  /** Tampilkan "@nama" sebagai keterangan singkat */
  at?: boolean;
}

export const PLATFORMS: Platform[] = [
  { key: "instagram", label: "Instagram", build: (u) => `https://www.instagram.com/${u}`, hosts: ["instagram.com"], placeholder: "namapengguna", at: true },
  { key: "facebook", label: "Facebook", build: (u) => `https://www.facebook.com/${u}`, hosts: ["facebook.com", "fb.com"], placeholder: "namapengguna atau tautan" },
  { key: "youtube", label: "YouTube", build: (u) => `https://www.youtube.com/@${u}`, hosts: ["youtube.com", "youtu.be"], placeholder: "@kanal atau tautan", at: true },
  { key: "tiktok", label: "TikTok", build: (u) => `https://www.tiktok.com/@${u}`, hosts: ["tiktok.com"], placeholder: "namapengguna", at: true },
  { key: "linkedin", label: "LinkedIn", build: (u) => `https://www.linkedin.com/in/${u}`, hosts: ["linkedin.com"], placeholder: "nama-profil atau tautan" },
  { key: "x", label: "X", build: (u) => `https://x.com/${u}`, hosts: ["x.com", "twitter.com"], placeholder: "namapengguna", at: true },
  { key: "threads", label: "Threads", build: (u) => `https://www.threads.net/@${u}`, hosts: ["threads.net", "threads.com"], placeholder: "namapengguna", at: true },
  { key: "scholar", label: "Google Scholar", build: (u) => `https://scholar.google.com/citations?user=${u}`, hosts: ["scholar.google.com", "scholar.google.co.id"], placeholder: "tautan profil Scholar" },
  { key: "sinta", label: "SINTA", build: (u) => `https://sinta.kemdiktisaintek.go.id/authors/profile/${u}`, hosts: ["sinta.kemdikbud.go.id", "sinta.kemdiktisaintek.go.id"], placeholder: "tautan atau ID SINTA" },
  { key: "orcid", label: "ORCID", build: (u) => `https://orcid.org/${u}`, hosts: ["orcid.org"], placeholder: "0000-0000-0000-0000" },
];

export type Link = { label: string; url: string };

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^(www|m|web)\./, "");
  } catch {
    return "";
  }
};

/** Ubah isian pengguna (nama pengguna, @nama, atau tautan lengkap) menjadi tautan. null bila kosong atau tidak sah. */
export function normalizeSocial(p: Platform, raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) {
    const h = hostOf(v);
    return p.hosts.some((x) => h === x || h.endsWith(`.${x}`)) ? v : null;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(v)) return normalizeSocial(p, `https://${v}`);
  const u = v.replace(/^@/, "").replace(/\s+/g, "");
  if (!/^[\w.\-]{1,100}$/.test(u)) return null;
  return p.build(u);
}

/** Platform dari sebuah tautan tersimpan (berdasarkan label, lalu host). */
export function platformOf(l: Link): Platform | undefined {
  return PLATFORMS.find((p) => p.label.toLowerCase() === l.label.toLowerCase()) ?? PLATFORMS.find((p) => p.hosts.includes(hostOf(l.url)));
}

/** Keterangan singkat untuk ditampilkan, mis. "@ramli" untuk Instagram. */
export function handleOf(l: Link): string | null {
  const p = platformOf(l);
  if (!p?.at) return null;
  try {
    const seg = new URL(l.url).pathname.split("/").filter(Boolean)[0] ?? "";
    const h = seg.replace(/^@/, "");
    return h ? `@${h}` : null;
  } catch {
    return null;
  }
}

/** Ringkasan satu baris untuk PDF, mis. "Instagram @ramli · YouTube @ramli · LinkedIn". */
export function socialLine(links: Link[] | null | undefined): string {
  return (links ?? []).map((l) => [l.label, handleOf(l)].filter(Boolean).join(" ")).join(" · ");
}
