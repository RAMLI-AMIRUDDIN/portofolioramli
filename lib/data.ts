import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import seed from "@/data/seed.json";
import { hasSupabase, publicClient } from "./supabase/server";
import { storageUrl } from "./format";
import { NON_CV_KINDS, type CvVersion, type Entry, type EntryKind, type Profile } from "./types";

/*
 * Lapisan data. Bila Supabase belum disetel (mis. saat pratinjau lokal),
 * data diambil dari data/seed.json agar tampilan tetap bisa dicoba.
 */

function normDate(v?: string) {
  if (!v) return null;
  if (/^\d{4}$/.test(v)) return `${v}-01-01`;
  if (/^\d{4}-\d{2}$/.test(v)) return `${v}-01`;
  return v;
}

type SeedEntry = (typeof seed.entries)[number] & Record<string, unknown>;

function seedEntries(): Entry[] {
  return (seed.entries as SeedEntry[]).map((e, i) => ({
    id: `seed-${i}`,
    kind: e.kind as EntryKind,
    title: e.title,
    institution: (e.institution as string) ?? null,
    location: null,
    category: (e.category as string) ?? null,
    level: (e.level as string) ?? null,
    start_date: normDate(e.start as string | undefined),
    end_date: normDate(e.end as string | undefined),
    date_precision: ((e.precision as string) ?? "year") as Entry["date_precision"],
    is_current: Boolean(e.is_current),
    description: (e.description as string) ?? null,
    publisher: (e.publisher as string) ?? null,
    isbn: (e.isbn as string) ?? null,
    doc_number: (e.doc_number as string) ?? null,
    pub_status: e.kind === "publikasi" ? (((e.pub_status as string) ?? "terbit") as Entry["pub_status"]) : null,
    url: null,
    evidence_url: null,
    cover_path: null,
    tags: (e.tags as string[]) ?? [],
    featured: Boolean(e.featured),
    visibility: "publik",
    status: "published",
    sort_order: i,
    media: [],
    cover_url: null,
  }));
}

function sortEntries(list: Entry[]) {
  return [...list].sort((a, b) => {
    if (a.is_current !== b.is_current) return a.is_current ? -1 : 1;
    const da = a.start_date ?? "0000";
    const db = b.start_date ?? "0000";
    if (da !== db) return db.localeCompare(da);
    return a.sort_order - b.sort_order;
  });
}

/*
 * Cache data publik:
 * - unstable_cache menyimpan hasil query di Data Cache Vercel (5 menit, tag "konten"),
 *   sehingga halaman dinamis (CV, detail entri, galeri, cari) tidak selalu memanggil database.
 *   Setiap perubahan dari panel memanggil revalidateTag(CONTENT_TAG) agar langsung segar.
 * - cache() dari React menyatukan panggilan yang sama dalam satu permintaan
 *   (layout, halaman, dan metadata sering meminta data yang sama).
 */
export const CONTENT_TAG = "konten";
const CACHE = { revalidate: 300, tags: [CONTENT_TAG] };

const fetchProfile = unstable_cache(
  async (): Promise<Profile> => {
    const { data, error } = await publicClient().from("profile").select("*").eq("id", 1).single();
    if (error || !data) throw new Error("Profil belum diisi di database.");
    const extra = ((data.photo_extra ?? []) as { path: string }[]).map((x) => storageUrl(x.path)).filter(Boolean) as string[];
    const main = storageUrl(data.photo_path);
    return { ...data, photo_url: main, photo_urls: [...(main ? [main] : []), ...extra] } as Profile;
  },
  ["profil-v2"],
  CACHE
);

const fetchEntries = unstable_cache(
  async (): Promise<Entry[]> => {
    const { data, error } = await publicClient().from("entries").select("*, media(*)");
    if (error) throw error;
    return sortEntries(
      (data as Entry[]).map((e) => ({
        ...e,
        cover_url: storageUrl(e.cover_path),
        media: (e.media ?? [])
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((m) => ({ ...m, url: storageUrl(m.storage_path) ?? undefined })),
      }))
    );
  },
  ["entri-v1"],
  CACHE
);

const fetchVersions = unstable_cache(
  async (): Promise<CvVersion[]> => {
    const { data, error } = await publicClient().from("cv_versions").select("*").order("sort_order");
    if (error) throw error;
    return data as CvVersion[];
  },
  ["versi-cv-v1"],
  CACHE
);

export const getProfile = cache(async (): Promise<Profile> => {
  if (!hasSupabase) {
    return { ...seed.profile, photo_path: null, photo_url: null, sections: [], theme: (process.env.THEME_PREVIEW as Profile["theme"]) || "modern" } as Profile;
  }
  return fetchProfile();
});

const allEntries = cache(async (): Promise<Entry[]> => (hasSupabase ? fetchEntries() : sortEntries(seedEntries())));

export async function getEntries(kind?: EntryKind | EntryKind[]): Promise<Entry[]> {
  const all = await allEntries();
  if (!kind) return all;
  const kinds = Array.isArray(kind) ? kind : [kind];
  return all.filter((e) => kinds.includes(e.kind));
}

export async function getEntry(id: string): Promise<Entry | null> {
  const all = await allEntries();
  return all.find((e) => e.id === id) ?? null;
}

export const getCvVersions = cache(async (): Promise<CvVersion[]> => {
  if (!hasSupabase) {
    return seed.cv_versions.map((v, i) => ({ ...v, id: v.slug, kinds: [], is_public: true, sort_order: i })) as CvVersion[];
  }
  return fetchVersions();
});

/** Menyaring entri untuk satu versi CV: berdasarkan tag dan/atau jenis. */
export function filterForVersion(entries: Entry[], v: CvVersion | undefined): Entry[] {
  if (!v) return entries;
  return entries.filter((e) => {
    if (NON_CV_KINDS.includes(e.kind)) return false;
    const kindOk = !v.kinds?.length || v.kinds.includes(e.kind);
    const tagOk = !v.tags?.length || e.tags.some((t) => v.tags.includes(t));
    return kindOk && tagOk;
  });
}

export function countSummary(entries: Entry[]) {
  const books = entries.filter((e) => e.kind === "publikasi" && (e.category === "Buku" || e.category === "Editor")).length;
  const talks = entries.filter((e) => e.kind === "pembicara").length;
  const firstYear = entries
    .filter((e) => e.kind === "pengalaman" && e.start_date)
    .map((e) => Number(e.start_date!.slice(0, 4)))
    .sort()[0];
  const years = firstYear ? new Date().getFullYear() - firstYear : null;
  return { books, talks, years };
}
