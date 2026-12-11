"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/data";
import { redirect } from "next/navigation";
import { requireAdmin, sessionClient } from "@/lib/supabase/server";
import { driveIdOf, driveTrash } from "@/lib/drive";
import { KIND_ORDER, THEME_VALUES, parseCvStyle, type EntryKind } from "@/lib/types";
import { IMPORT_MAX } from "@/lib/import";
import { PLATFORMS, normalizeSocial } from "@/lib/social";

async function admin() {
  const a = await requireAdmin();
  if (!a) throw new Error("Hanya pengelola yang boleh melakukan ini.");
  return a.supabase;
}

const str = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

/** "2019", "2019-03", atau "2019-03-16" → tanggal + ketelitian; null bila format salah */
function parseDate(v: string | null): { date: string | null; precision: "year" | "month" | "day" | null } | null {
  if (!v) return { date: null, precision: null };
  if (/^\d{4}$/.test(v)) return { date: `${v}-01-01`, precision: "year" };
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) return { date: `${v}-01`, precision: "month" };
  if (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) return { date: v, precision: "day" };
  return null;
}

/** Kembali ke halaman form dengan pesan yang bisa dibaca, bukan halaman error. */
function fail(path: string, message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}galat=${encodeURIComponent(message)}`);
}

/** Hanya terima tautan http/https (menolak javascript: dan sejenisnya). */
function safeUrl(v: string | null): string | null {
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function friendly(msg: string) {
  if (/check constraint.*end_date|entries_check/i.test(msg)) return "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
  if (/slug.*unique|duplicate key/i.test(msg)) return "Alamat versi CV itu sudah dipakai. Pilih alamat lain.";
  if (/cv_versions_slug_check/i.test(msg)) return "Alamat versi CV hanya boleh huruf kecil, angka, dan tanda hubung.";
  return `Belum tersimpan: ${msg}`;
}

function refresh() {
  revalidateTag(CONTENT_TAG); // data publik di cache (lib/data.ts)
  revalidatePath("/", "layout");
}

export async function saveEntry(form: FormData) {
  const supabase = await admin();
  const id = str(form, "id");
  const kindIn = str(form, "kind") ?? "kegiatan";
  const back = id ? `/admin/entri/${id}` : `/admin/entri/baru?jenis=${kindIn}`;
  const addAnother = form.get("lanjut") === "tambah";
  const start = parseDate(str(form, "start"));
  const end = parseDate(str(form, "end"));
  if (!start || !end)
    fail(back, "Format tanggal belum benar. Tulis tahun (2022), bulan (2022-05), atau tanggal lengkap (2022-05-21).");
  if (start.date && end.date && start.precision !== end.precision)
    fail(back, "Tulis tanggal mulai dan selesai dengan format yang sama, misalnya 2021 dan 2023, atau 2021-03 dan 2021-12.");
  if (start.date && end.date && end.date < start.date) fail(back, "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
  const row = {
    kind: str(form, "kind") as EntryKind,
    title: str(form, "title") ?? "",
    institution: str(form, "institution"),
    location: str(form, "location"),
    category: str(form, "category"),
    level: str(form, "level"),
    start_date: start.date,
    end_date: end.date,
    date_precision: start.precision ?? end.precision ?? "year",
    is_current: form.get("is_current") === "on",
    description: str(form, "description"),
    publisher: str(form, "publisher"),
    isbn: str(form, "isbn"),
    doc_number: str(form, "doc_number")?.slice(0, 80) ?? null,
    pub_status: str(form, "kind") === "publikasi" ? (str(form, "pub_status") ?? "terbit") : null,
    url: safeUrl(str(form, "url")),
    evidence_url: driveIdOf(str(form, "evidence_url")) ? str(form, "evidence_url") : safeUrl(str(form, "evidence_url")),
    tags: (str(form, "tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    featured: form.get("featured") === "on",
    visibility: str(form, "visibility") ?? "publik",
    status: str(form, "status") ?? "published",
    sort_order: Number(str(form, "sort_order") ?? 0) || 0,
  };
  if (!row.title) fail(back, "Judul wajib diisi.");
  if (str(form, "url") && !row.url) fail(back, "Tautan lain harus diawali https://");
  if (str(form, "evidence_url") && !row.evidence_url) fail(back, "Tautan bukti harus diawali https://");
  if (id) {
    const { error } = await supabase.from("entries").update(row).eq("id", id);
    if (error) fail(back, friendly(error.message));
    refresh();
    redirect(`/admin/entri/${id}?tersimpan=1`);
  }
  const { data, error } = await supabase.from("entries").insert(row).select("id").single();
  if (error || !data) fail(back, friendly(error?.message ?? "tidak diketahui"));
  refresh();
  if (addAnother) redirect(`/admin/entri/baru?jenis=${row.kind}&tersimpan=1`);
  redirect(`/admin/entri/${data.id}?tersimpan=1&baru=1`);
}

/** Tombol cepat di daftar entri: terbitkan/jadikan draf, sorotan ya/tidak. */
export async function quickToggle(form: FormData) {
  const supabase = await admin();
  const id = str(form, "id")!;
  const field = str(form, "field");
  const value = str(form, "value");
  if (field === "status" && (value === "published" || value === "draft")) {
    await supabase.from("entries").update({ status: value }).eq("id", id);
  } else if (field === "featured") {
    await supabase.from("entries").update({ featured: value === "true" }).eq("id", id);
  }
  refresh();
  revalidatePath("/admin");
}

export async function deleteEntry(form: FormData) {
  const supabase = await admin();
  const id = str(form, "id")!;
  const { data: media } = await supabase.from("media").select("storage_path").eq("entry_id", id);
  const { data: entry } = await supabase.from("entries").select("cover_path").eq("id", id).single();
  const paths = [...(media ?? []).map((m) => m.storage_path), entry?.cover_path].filter(Boolean) as string[];
  const { error } = await supabase.from("entries").delete().eq("id", id);
  if (error) fail(`/admin/entri/${id}`, friendly(error.message));
  await driveTrash(paths); // berkas dibuang setelah entri benar-benar terhapus
  refresh();
  redirect("/admin?terhapus=1");
}

export async function deleteMedia(form: FormData) {
  const supabase = await admin();
  const id = str(form, "media_id")!;
  const { data } = await supabase.from("media").select("storage_path, entry_id").eq("id", id).single();
  if (data) {
    const { error } = await supabase.from("media").delete().eq("id", id);
    if (!error) await driveTrash([data.storage_path]);
    refresh();
    revalidatePath(`/admin/entri/${data.entry_id}`);
  }
}

export async function updateMedia(form: FormData) {
  const supabase = await admin();
  const id = str(form, "media_id")!;
  await supabase
    .from("media")
    .update({ caption: str(form, "caption"), drive_url: safeUrl(str(form, "drive_url")), sort_order: Number(str(form, "sort_order") ?? 0) || 0 })
    .eq("id", id);
  refresh();
}

export async function removeCover(form: FormData) {
  const supabase = await admin();
  const id = str(form, "id")!;
  const { data } = await supabase.from("entries").select("cover_path").eq("id", id).single();
  const { error } = await supabase.from("entries").update({ cover_path: null }).eq("id", id);
  if (!error) await driveTrash([data?.cover_path]);
  refresh();
  revalidatePath(`/admin/entri/${id}`);
}

export async function saveProfile(form: FormData) {
  const supabase = await admin();
  // Media sosial per platform (nama pengguna atau tautan), lalu tautan lain "Nama | alamat"
  const bad: string[] = [];
  const social = PLATFORMS.flatMap((p) => {
    const raw = str(form, `soc_${p.key}`);
    const url = normalizeSocial(p, raw);
    if (raw && !url) bad.push(p.label);
    return url ? [{ label: p.label, url }] : [];
  });
  if (bad.length) fail("/admin/profil", `Isian ${bad.join(", ")} tidak dikenali. Tulis nama pengguna saja, atau tempel tautan profil lengkap.`);
  const other = (str(form, "links") ?? "")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter(([label, url]) => label && url && /^https?:\/\//.test(url))
    .map(([label, url]) => ({ label: label.slice(0, 40), url: url.slice(0, 300) }));
  const links = [...social, ...other].slice(0, 20);
  const sections = [...new Set(form.getAll("sections").map(String).filter((k) => /^[a-z_]{2,30}$/.test(k)))];
  const { error } = await supabase
    .from("profile")
    .update({
      full_name: str(form, "full_name") ?? "",
      short_name: str(form, "short_name") ?? "",
      headline: str(form, "headline") ?? "",
      summary: str(form, "summary") ?? "",
      city: str(form, "city") ?? "",
      email_public: str(form, "email_public"),
      links,
      sections,
      theme: (THEME_VALUES as string[]).includes(str(form, "theme") ?? "") ? str(form, "theme") : "modern",
    })
    .eq("id", 1);
  if (error) fail("/admin/profil", friendly(error.message));
  const { error: e2 } = await supabase.from("profile_private").upsert({
    id: 1,
    phone: str(form, "phone"),
    email_other: str(form, "email_other"),
    birth_place: str(form, "birth_place"),
    birth_date: str(form, "birth_date"),
    address_domicile: str(form, "address_domicile"),
    address_ktp: str(form, "address_ktp"),
    notes: str(form, "notes"),
  });
  if (e2) fail("/admin/profil", friendly(e2.message));
  refresh();
  redirect("/admin/profil?tersimpan=1");
}

export async function saveVersion(form: FormData) {
  const supabase = await admin();
  const id = str(form, "id");
  const row = {
    slug: (str(form, "slug") ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
    name: str(form, "name") ?? "",
    description: str(form, "description"),
    tags: (str(form, "tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    is_public: form.get("is_public") === "on",
    sort_order: Number(str(form, "sort_order") ?? 0) || 0,
  };
  if (!row.slug || !row.name) fail("/admin/profil#versi", "Nama dan alamat versi CV wajib diisi.");
  const { error } = id ? await supabase.from("cv_versions").update(row).eq("id", id) : await supabase.from("cv_versions").insert(row);
  if (error) fail("/admin/profil#versi", friendly(error.message));
  refresh();
  redirect("/admin/profil?tersimpan=1#versi");
}

export async function deleteVersion(form: FormData) {
  const supabase = await admin();
  await supabase.from("cv_versions").delete().eq("id", str(form, "id")!);
  refresh();
  redirect("/admin/profil#versi");
}

export async function setInvitationStatus(form: FormData) {
  const supabase = await admin();
  await supabase.from("invitations").update({ status: str(form, "status") }).eq("id", str(form, "id")!);
  revalidatePath("/admin/undangan");
}

export async function signOut() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}

export async function createShareLink(form: FormData) {
  const supabase = await admin();
  const label = str(form, "label");
  const version = str(form, "version_slug");
  const days = Number(str(form, "days") ?? "30");
  if (!label || !version) fail("/admin/tautan", "Isi keterangan dan pilih versi CV.");
  const { error } = await supabase.from("share_links").insert({
    token: randomBytes(24).toString("hex"),
    label,
    version_slug: version,
    include_private: form.get("include_private") === "on",
    style: parseCvStyle(str(form, "style")),
    expires_at: days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null,
  });
  if (error) fail("/admin/tautan", friendly(error.message));
  revalidatePath("/admin/tautan");
  redirect("/admin/tautan?dibuat=1");
}

export async function revokeShareLink(form: FormData) {
  const supabase = await admin();
  await supabase.from("share_links").update({ revoked: true }).eq("id", str(form, "id")!);
  revalidatePath("/admin/tautan");
}

export async function deleteShareLink(form: FormData) {
  const supabase = await admin();
  await supabase.from("share_links").delete().eq("id", str(form, "id")!);
  revalidatePath("/admin/tautan");
}

/** Impor massal: semua baris disimpan sebagai draf agar bisa ditinjau sebelum tampil. */
export async function importEntries(form: FormData) {
  const supabase = await admin();
  let rows: unknown;
  try {
    rows = JSON.parse(String(form.get("rows") ?? "[]"));
  } catch {
    fail("/admin/impor", "Data impor tidak terbaca. Coba pratinjau ulang.");
  }
  if (!Array.isArray(rows) || !rows.length) fail("/admin/impor", "Belum ada baris yang dicentang.");
  if (rows.length > IMPORT_MAX) fail("/admin/impor", `Paling banyak ${IMPORT_MAX} baris sekali impor.`);
  const s = (v: unknown, max = 2000) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const clean = (rows as Record<string, unknown>[]).flatMap((r) => {
    const title = s(r.title, 400);
    const kind = s(r.kind) as EntryKind | null;
    if (!title || !kind || !KIND_ORDER.includes(kind)) return [];
    let start = parseDate(s(r.start));
    let end = parseDate(s(r.end));
    if (!start) start = { date: null, precision: null };
    if (!end) end = { date: null, precision: null };
    const isCurrent = r.is_current === true;
    if (isCurrent || (start.date && end.date && (start.precision !== end.precision || end.date < start.date))) end = { date: null, precision: null };
    return [
      {
        kind,
        title,
        institution: s(r.institution, 300),
        location: s(r.location, 200),
        category: s(r.category, 100),
        level: s(r.level, 100),
        start_date: start.date,
        end_date: end.date,
        date_precision: start.precision ?? end.precision ?? "year",
        is_current: isCurrent,
        description: s(r.description, 5000),
        publisher: s(r.publisher, 300),
        isbn: s(r.isbn, 40),
        doc_number: s(r.doc_number, 80),
        pub_status: kind === "publikasi" ? "terbit" : null,
        url: safeUrl(s(r.url)),
        tags: Array.isArray(r.tags) ? (r.tags as unknown[]).map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 20) : [],
        visibility: "publik",
        status: "draft",
      },
    ];
  });
  if (!clean.length) fail("/admin/impor", "Tidak ada baris yang lengkap (setiap baris butuh jenis dan judul).");
  const { error } = await supabase.from("entries").insert(clean);
  if (error) fail("/admin/impor", friendly(error.message));
  refresh();
  redirect(`/admin?status=draft&diimpor=${clean.length}`);
}

/* ===== Testimoni publik ===== */
export async function createTestimonialLink(form: FormData) {
  const supabase = await admin();
  const label = str(form, "label");
  const days = Number(str(form, "days") ?? "30");
  const max = Math.min(500, Math.max(1, Number(str(form, "max_uses") ?? "30") || 30));
  if (!label) fail("/admin/testimoni", "Isi keterangan tautan, misalnya nama kegiatan.");
  const { error } = await supabase.from("testimonial_links").insert({
    token: randomBytes(24).toString("hex"),
    label,
    max_uses: max,
    expires_at: days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null,
  });
  if (error) fail("/admin/testimoni", friendly(error.message));
  revalidatePath("/admin/testimoni");
  redirect("/admin/testimoni?dibuat=1");
}

export async function revokeTestimonialLink(form: FormData) {
  const supabase = await admin();
  await supabase.from("testimonial_links").update({ revoked: true }).eq("id", str(form, "id")!);
  revalidatePath("/admin/testimoni");
}

export async function deleteTestimonialLink(form: FormData) {
  const supabase = await admin();
  await supabase.from("testimonial_links").delete().eq("id", str(form, "id")!);
  revalidatePath("/admin/testimoni");
}

/** Setujui (tampilkan) atau sembunyikan testimoni. Hanya untuk entri berjenis testimoni. */
export async function setTestimonialStatus(form: FormData) {
  const supabase = await admin();
  const status = str(form, "status") === "published" ? "published" : "draft";
  await supabase.from("entries").update({ status }).eq("id", str(form, "id")!).eq("kind", "testimoni");
  refresh();
  revalidatePath("/admin/testimoni");
}

export async function deleteTestimonial(form: FormData) {
  const supabase = await admin();
  await supabase.from("entries").delete().eq("id", str(form, "id")!).eq("kind", "testimoni");
  refresh();
  revalidatePath("/admin/testimoni");
}

/** Hapus berkas bukti unggahan (atau tautan bukti) dari sebuah entri. */
export async function removeEvidence(form: FormData) {
  const supabase = await admin();
  const id = str(form, "id")!;
  const { data } = await supabase.from("entries").select("evidence_url").eq("id", id).single();
  const { error } = await supabase.from("entries").update({ evidence_url: null }).eq("id", id);
  if (!error) await driveTrash([data?.evidence_url]);
  refresh();
  revalidatePath(`/admin/entri/${id}`);
}

/* ===== Foto profil bergulir ===== */
type ExtraPhoto = { path: string; jpg: string | null };

/** Jadikan foto tambahan sebagai foto utama (foto utama lama pindah ke daftar tambahan). */
export async function promoteProfilePhoto(form: FormData) {
  const supabase = await admin();
  const i = Number(str(form, "i"));
  const { data } = await supabase.from("profile").select("photo_path, photo_jpg_path, photo_extra").eq("id", 1).single();
  const list = ((data?.photo_extra ?? []) as ExtraPhoto[]).slice();
  const pick = list[i];
  if (!pick) return;
  list.splice(i, 1);
  if (data?.photo_path) list.unshift({ path: data.photo_path, jpg: data.photo_jpg_path ?? null });
  await supabase.from("profile").update({ photo_path: pick.path, photo_jpg_path: pick.jpg, photo_extra: list.slice(0, 8) }).eq("id", 1);
  refresh();
  revalidatePath("/admin/profil");
}

export async function deleteProfilePhoto(form: FormData) {
  const supabase = await admin();
  const i = Number(str(form, "i"));
  const { data } = await supabase.from("profile").select("photo_extra").eq("id", 1).single();
  const list = ((data?.photo_extra ?? []) as ExtraPhoto[]).slice();
  const [gone] = list.splice(i, 1);
  if (!gone) return;
  const { error } = await supabase.from("profile").update({ photo_extra: list }).eq("id", 1);
  if (!error) await driveTrash([gone.path, gone.jpg]);
  refresh();
  revalidatePath("/admin/profil");
}

/** Geser urutan foto tambahan (arah -1 = ke depan, 1 = ke belakang). */
export async function moveProfilePhoto(form: FormData) {
  const supabase = await admin();
  const i = Number(str(form, "i"));
  const d = Number(str(form, "d")) < 0 ? -1 : 1;
  const { data } = await supabase.from("profile").select("photo_extra").eq("id", 1).single();
  const list = ((data?.photo_extra ?? []) as ExtraPhoto[]).slice();
  const j = i + d;
  if (!list[i] || !list[j]) return;
  [list[i], list[j]] = [list[j], list[i]];
  await supabase.from("profile").update({ photo_extra: list }).eq("id", 1);
  refresh();
  revalidatePath("/admin/profil");
}
