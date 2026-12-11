"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const MAX = 4 * 1024 * 1024;

/** Unggah sertifikat/SK/piagam (PDF atau foto) sebagai bukti entri. Disimpan di Google Drive. */
export function EvidenceUploader({ entryId, hasFile }: { entryId: string; hasFile: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(f.type)) return setStatus("Pilih berkas PDF, JPG, atau PNG.");
    if (f.size > MAX)
      return setStatus(`Berkas ${(f.size / 1048576).toFixed(1)} MB, batasnya 4 MB. Kecilkan dulu (misalnya lewat ilovepdf.com/compress_pdf), lalu unggah lagi.`);
    setBusy(true);
    setStatus("Mengunggah ke Google Drive…");
    try {
      const fd = new FormData();
      fd.set("mode", "bukti");
      fd.set("entryId", entryId);
      fd.set("file", f);
      const res = await fetch("/admin/unggah", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || `Server menjawab ${res.status}.`);
      setStatus("Bukti tersimpan. Entri kini bertanda Berbukti.");
      router.refresh();
    } catch (e) {
      setStatus(`Gagal mengunggah: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label className="btn btn-blue" style={{ opacity: busy ? 0.6 : 1 }}>
        {busy ? "Mengunggah…" : hasFile ? "Ganti berkas bukti" : "Unggah PDF atau foto sertifikat"}
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="visually-hidden"
          disabled={busy}
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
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
