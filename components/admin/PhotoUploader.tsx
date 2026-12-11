"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

type Mode = "media" | "cover" | "profile";

/** Mengecilkan foto di perangkat (WebP, sisi terpanjang 1600 px) sebelum diunggah. */
async function compress(file: File, max = 1600, type = "image/webp"): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, width, height);
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Gagal memproses foto"))), type, 0.85));
  return { blob, width, height };
}

export function PhotoUploader({ mode, entryId }: { mode: Mode; entryId?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const supabase = browserClient();
    const list = mode === "media" ? [...files] : [files[0]];
    let done = 0;
    try {
      for (const file of list) {
        setStatus(`Mengunggah ${done + 1} dari ${list.length}…`);
        const { blob, width, height } = await compress(file, mode === "profile" ? 1000 : 1600);
        const folder = mode === "profile" ? "profil" : `entri/${entryId}`;
        const path = `${folder}/${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage.from("media").upload(path, blob, { contentType: "image/webp", upsert: false });
        if (error) throw error;
        if (mode === "media") {
          const { error: e2 } = await supabase.from("media").insert({ entry_id: entryId, storage_path: path, width, height, sort_order: done });
          if (e2) throw e2;
        } else if (mode === "cover") {
          const { error: e2 } = await supabase.from("entries").update({ cover_path: path }).eq("id", entryId);
          if (e2) throw e2;
        } else {
          // Salinan JPEG kecil untuk PDF CV (PDF tidak mendukung WebP)
          const jpg = await compress(file, 600, "image/jpeg");
          const jpgPath = `profil/${crypto.randomUUID()}.jpg`;
          const { error: ej } = await supabase.storage.from("media").upload(jpgPath, jpg.blob, { contentType: "image/jpeg", upsert: false });
          if (ej) throw ej;
          const { error: e2 } = await supabase.from("profile").update({ photo_path: path, photo_jpg_path: jpgPath }).eq("id", 1);
          if (e2) throw e2;
        }
        done++;
      }
      setStatus(`${done} foto terunggah.`);
      await fetch("/admin/segarkan", { method: "POST" });
      router.refresh();
    } catch (err) {
      setStatus(`Unggahan berhenti: ${(err as Error).message}. ${done} foto sudah tersimpan.`);
    } finally {
      setBusy(false);
    }
  }

  const label = mode === "media" ? "Tambah foto" : mode === "cover" ? "Unggah sampul" : "Ganti foto profil";
  return (
    <div style={{ margin: "12px 0" }}>
      <label className="btn btn-blue" style={{ opacity: busy ? 0.6 : 1 }}>
        {label}
        <input
          type="file"
          accept="image/*"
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
