import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/data";
import { driveConfigured, driveTrash, driveUpload } from "@/lib/drive";
import { requireAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // foto sudah dikecilkan di perangkat; batas aman Vercel 4,5 MB
const OK_TYPES = ["image/webp", "image/jpeg", "image/png"];
const EVIDENCE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const err = (message: string, status = 400) => Response.json({ ok: false, message }, { status });

/**
 * Menerima foto yang sudah dikecilkan dari panel, menyimpannya ke Google Drive,
 * lalu mencatatnya di database. mode: media (foto entri) | cover (sampul buku) | profile (foto profil).
 */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return err("Sesi berakhir. Silakan masuk lagi.", 401);
  if (!driveConfigured) return err("Penyimpanan Google Drive belum tersambung. Isi GAS_URL dan DRIVE_TOKEN di Vercel.", 503);
  const { supabase } = admin;

  const form = await req.formData();
  const mode = String(form.get("mode") ?? "");
  const entryId = String(form.get("entryId") ?? "");
  const main = form.get("file");
  const jpg = form.get("jpg");
  if (!["media", "cover", "profile", "profile_extra", "bukti"].includes(mode)) return err("Jenis unggahan tidak dikenal.");
  const allowed = mode === "bukti" ? EVIDENCE_TYPES : OK_TYPES;
  if (!(main instanceof Blob) || !allowed.includes(main.type))
    return err(mode === "bukti" ? "Berkas bukti harus PDF, JPG, atau PNG." : "Berkas foto tidak sah.");
  if (main.size > MAX_BYTES) return err("Berkas lebih dari 4 MB. Kecilkan dulu (misalnya lewat ilovepdf.com/compress_pdf), lalu unggah lagi.");
  const isProfile = mode === "profile" || mode === "profile_extra";
  if (!isProfile && !/^[0-9a-f-]{36}$/.test(entryId)) return err("Entri tidak dikenal.");

  const folder = isProfile ? "profil" : `entri/${entryId}`;
  const ext = main.type === "application/pdf" ? "pdf" : main.type === "image/webp" ? "webp" : main.type === "image/png" ? "png" : "jpg";
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);

  let path: string;
  try {
    path = await driveUpload(await main.arrayBuffer(), main.type, `${mode}-${stamp}.${ext}`, folder);
  } catch (e) {
    return err((e as Error).message, 502);
  }

  if (mode === "media") {
    const { count } = await supabase.from("media").select("id", { count: "exact", head: true }).eq("entry_id", entryId);
    const width = Number(form.get("width")) || null;
    const height = Number(form.get("height")) || null;
    const { error } = await supabase.from("media").insert({ entry_id: entryId, storage_path: path, width, height, sort_order: count ?? 0 });
    if (error) {
      await driveTrash([path]);
      return err(`Foto tersimpan di Drive tetapi gagal dicatat: ${error.message}`, 500);
    }
  } else if (mode === "bukti") {
    const { data: old } = await supabase.from("entries").select("evidence_url").eq("id", entryId).single();
    const { error } = await supabase.from("entries").update({ evidence_url: path }).eq("id", entryId);
    if (error) {
      await driveTrash([path]);
      return err(`Bukti gagal dicatat: ${error.message}`, 500);
    }
    await driveTrash([old?.evidence_url]);
  } else if (mode === "cover") {
    const { data: old } = await supabase.from("entries").select("cover_path").eq("id", entryId).single();
    const { error } = await supabase.from("entries").update({ cover_path: path }).eq("id", entryId);
    if (error) {
      await driveTrash([path]);
      return err(`Sampul gagal dicatat: ${error.message}`, 500);
    }
    await driveTrash([old?.cover_path]);
  } else {
    let jpgPath: string | null = null;
    if (jpg instanceof Blob && jpg.type === "image/jpeg" && jpg.size <= MAX_BYTES) {
      try {
        jpgPath = await driveUpload(await jpg.arrayBuffer(), "image/jpeg", `profil-cv-${stamp}.jpg`, "profil");
      } catch {
        jpgPath = null; // foto untuk PDF tidak wajib
      }
    }
    if (mode === "profile_extra") {
      // Foto tambahan yang bergulir di beranda (maks 8)
      const { data: cur } = await supabase.from("profile").select("photo_extra").eq("id", 1).single();
      const list = (cur?.photo_extra ?? []) as { path: string; jpg: string | null }[];
      if (list.length >= 8) {
        await driveTrash([path, jpgPath]);
        return err("Sudah ada 8 foto tambahan. Hapus salah satu dulu.");
      }
      const { error } = await supabase.from("profile").update({ photo_extra: [...list, { path, jpg: jpgPath }] }).eq("id", 1);
      if (error) {
        await driveTrash([path, jpgPath]);
        return err(`Foto gagal dicatat: ${error.message}`, 500);
      }
    } else {
      const { data: old } = await supabase.from("profile").select("photo_path, photo_jpg_path").eq("id", 1).single();
      const { error } = await supabase.from("profile").update({ photo_path: path, photo_jpg_path: jpgPath }).eq("id", 1);
      if (error) {
        await driveTrash([path, jpgPath]);
        return err(`Foto profil gagal dicatat: ${error.message}`, 500);
      }
      await driveTrash([old?.photo_path, old?.photo_jpg_path]);
    }
  }

  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
  return Response.json({ ok: true, path });
}
