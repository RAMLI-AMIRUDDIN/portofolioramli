"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

type Mode = "media" | "cover" | "profile";

/** Mengecilkan foto di perangkat sebelum diunggah (WebP untuk situs, JPEG untuk PDF). */
async function compress(file: File, max = 1600, type = "image/webp"): Promise<{ blob: Blob; width: number; height: number }> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error(
      `“${file.name}” tidak bisa dibaca. Pilih foto berformat JPG atau PNG (foto HEIC dari iPhone: ubah dulu ke JPG atau kirim lewat galeri).`
    );
  }
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (type === "image/jpeg") {
    ctx.fillStyle = "#ffffff"; // latar putih untuk foto PNG transparan
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const blob = await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Foto gagal diproses di perangkat ini."))), type, 0.85)
  );
  return { blob, width, height };
}

export function PhotoUploader({ mode, entryId }: { mode: Mode; entryId?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const supabase = browserClient();
    const list = mode === "media" ? [...files] : [files[0]];
    let done = 0;
    try {
      // Urutan foto baru melanjutkan foto yang sudah ada
      let startOrder = 0;
      if (mode === "media") {
        const { count } = await supabase.from("media").select("id", { count: "exact", head: true }).eq("entry_id", entryId);
        startOrder = count ?? 0;
      }
      // Berkas lama yang akan diganti (sampul / foto profil), dihapus setelah penggantian berhasil
      let oldPaths: string[] = [];
      if (mode === "cover") {
        const { data } = await supabase.from("entries").select("cover_path").eq("id", entryId).single();
        oldPaths = [data?.cover_path].filter(Boolean) as string[];
      } else if (mode === "profile") {
        const { data } = await supabase.from("profile").select("photo_path, photo_jpg_path").eq("id", 1).single();
        oldPaths = [data?.photo_path, data?.photo_jpg_path].filter(Boolean) as string[];
      }

      for (const file of list) {
        setStatus(`Mengunggah ${done + 1} dari ${list.length}…`);
        const { blob, width, height } = await compress(file, mode === "profile" ? 1000 : 1600);
        const folder = mode === "profile" ? "profil" : `entri/${entryId}`;
        const path = `${folder}/${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage.from("media").upload(path, blob, { contentType: "image/webp", upsert: false });
        if (error) throw error;
        let e2: { message: string } | null = null;
        if (mode === "media") {
          ({ error: e2 } = await supabase
            .from("media")
            .insert({ entry_id: entryId, storage_path: path, width, height, sort_order: startOrder + done }));
        } else if (mode === "cover") {
          ({ error: e2 } = await supabase.from("entries").update({ cover_path: path }).eq("id", entryId));
        } else {
          // Salinan JPEG kecil untuk PDF CV (PDF tidak mendukung WebP)
          const jpg = await compress(file, 600, "image/jpeg");
          const jpgPath = `profil/${crypto.randomUUID()}.jpg`;
          const { error: ej } = await supabase.storage.from("media").upload(jpgPath, jpg.blob, { contentType: "image/jpeg", upsert: false });
          if (ej) {
            await supabase.storage.from("media").remove([path]);
            throw ej;
          }
          ({ error: e2 } = await supabase.from("profile").update({ photo_path: path, photo_jpg_path: jpgPath }).eq("id", 1));
          if (e2) await supabase.storage.from("media").remove([jpgPath]);
        }
        if (e2) {
          await supabase.storage.from("media").remove([path]); // jangan tinggalkan berkas yatim
          throw new Error(e2.message);
        }
        done++;
      }
      if (oldPaths.length) await supabase.storage.from("media").remove(oldPaths);
      setStatus(`${done} foto terunggah.`);
    } catch (err) {
      const msg = (err as Error).message || "galat tidak diketahui";
      setStatus(`Unggahan berhenti: ${msg}${done ? ` ${done} foto sebelumnya sudah tersimpan.` : ""}`);
    } finally {
      if (done > 0) {
        await fetch("/admin/segarkan", { method: "POST" }).catch(() => null);
        router.refresh();
      }
      if (input.current) input.current.value = ""; // agar foto yang sama bisa dipilih lagi
      setBusy(false);
    }
  }

  const label = mode === "media" ? "Tambah foto" : mode === "cover" ? "Unggah sampul" : "Ganti foto profil";
  return (
    <div style={{ margin: "12px 0" }}>
      <label className="btn btn-blue" style={{ opacity: busy ? 0.6 : 1 }}>
        {busy ? "Mengunggah…" : label}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          multiple={mode === "media"}
          disabled={busy}
          onChange={(ev) => upload(ev.target.files)}
          className="visually-hidden"
        />
      </label>
      {status && (
        <p className="muted" role="status" style={{ marginTop: 8 }}>
          {status}
        </p>
      )}
    </div>
  );
}
