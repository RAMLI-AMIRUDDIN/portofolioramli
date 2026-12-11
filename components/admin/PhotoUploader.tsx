"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Mode = "media" | "cover" | "profile" | "profile_extra";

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
  let blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
  // Beberapa browser lama belum bisa membuat WebP: pakai JPEG
  if (!blob || (type === "image/webp" && blob.type !== "image/webp")) {
    blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.85));
  }
  if (!blob) throw new Error("Foto gagal diproses di perangkat ini.");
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
    const list = mode === "media" || mode === "profile_extra" ? [...files] : [files[0]];
    let done = 0;
    try {
      for (const file of list) {
        setStatus(`Mengunggah ${done + 1} dari ${list.length} ke Google Drive…`);
        const isProfile = mode === "profile" || mode === "profile_extra";
        const main = await compress(file, isProfile ? 1000 : 1600);
        const fd = new FormData();
        fd.set("mode", mode);
        if (entryId) fd.set("entryId", entryId);
        fd.set("file", main.blob, "foto");
        fd.set("width", String(main.width));
        fd.set("height", String(main.height));
        if (isProfile) {
          // Salinan JPEG kecil untuk PDF CV (PDF tidak mendukung WebP)
          const jpg = await compress(file, 600, "image/jpeg");
          fd.set("jpg", jpg.blob, "foto-cv.jpg");
        }
        const res = await fetch("/admin/unggah", { method: "POST", body: fd });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
        if (!res.ok || !data.ok) throw new Error(data.message || `Server menjawab ${res.status}.`);
        done++;
      }
      setStatus(`${done} foto tersimpan di Google Drive.`);
    } catch (err) {
      const msg = (err as Error).message || "galat tidak diketahui";
      setStatus(`Unggahan berhenti: ${msg}${done ? ` ${done} foto sebelumnya sudah tersimpan.` : ""}`);
    } finally {
      if (done > 0) router.refresh();
      if (input.current) input.current.value = ""; // agar foto yang sama bisa dipilih lagi
      setBusy(false);
    }
  }

  const label = mode === "media" ? "Tambah foto" : mode === "cover" ? "Unggah sampul" : mode === "profile_extra" ? "Tambah foto bergulir" : "Ganti foto utama";
  return (
    <div style={{ margin: "12px 0" }}>
      <label className="btn btn-blue" style={{ opacity: busy ? 0.6 : 1 }}>
        {busy ? "Mengunggah…" : label}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          multiple={mode === "media" || mode === "profile_extra"}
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
