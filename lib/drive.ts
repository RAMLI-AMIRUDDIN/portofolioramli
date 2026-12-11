import "server-only";

/*
 * Penyimpanan foto di Google Drive lewat Google Apps Script (apps-script/Kode.gs).
 * Butuh GAS_URL dan DRIVE_TOKEN di environment server (Vercel). Token tidak pernah dikirim ke browser.
 */

export const driveConfigured = Boolean(process.env.GAS_URL && process.env.DRIVE_TOKEN);

export const DRIVE_PREFIX = "drive:";
const ID_RE = /^[A-Za-z0-9_-]{20,}$/;

export function isDriveId(id: string) {
  return ID_RE.test(id);
}

/** "drive:<id>" → "<id>" (atau null bila bukan berkas Drive) */
export function driveIdOf(path: string | null | undefined): string | null {
  if (!path?.startsWith(DRIVE_PREFIX)) return null;
  const id = path.slice(DRIVE_PREFIX.length);
  return isDriveId(id) ? id : null;
}

async function call<T>(payload: Record<string, unknown>, timeoutMs = 25000): Promise<T> {
  if (!driveConfigured) throw new Error("Penyimpanan Google Drive belum tersambung (GAS_URL / DRIVE_TOKEN belum diisi di Vercel).");
  let res: Response;
  try {
    res = await fetch(process.env.GAS_URL!, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, token: process.env.DRIVE_TOKEN }),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const timeout = (e as Error).name === "TimeoutError";
    throw new Error(
      timeout
        ? "Google Drive terlalu lama menjawab. Coba lagi sebentar."
        : "Google Drive tidak bisa dihubungi. Periksa GAS_URL di Vercel, lalu coba lagi."
    );
  }
  const text = await res.text();
  let data: { ok: boolean; error?: string } & T;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Google Drive tidak memberi jawaban yang dikenali. Periksa apakah Apps Script sudah diterapkan sebagai Aplikasi web untuk “Siapa saja”.");
  }
  if (!data.ok) throw new Error(`Google Drive: ${data.error ?? "galat tidak diketahui"}`);
  return data;
}

export async function driveUpload(bytes: ArrayBuffer, mimeType: string, name: string, folder: string): Promise<string> {
  const { id } = await call<{ id: string }>(
    { action: "upload", data: Buffer.from(bytes).toString("base64"), mimeType, name, folder },
    60000
  );
  return `${DRIVE_PREFIX}${id}`;
}

export async function driveGet(id: string): Promise<{ bytes: Buffer; mimeType: string } | null> {
  if (!isDriveId(id) || !driveConfigured) return null;
  try {
    const d = await call<{ data: string; mimeType: string }>({ action: "get", id });
    return { bytes: Buffer.from(d.data, "base64"), mimeType: d.mimeType };
  } catch {
    return null;
  }
}

/** Memindahkan berkas ke Sampah Drive. Jalur non-Drive diabaikan. Kegagalan tidak menghentikan proses. */
export async function driveTrash(paths: (string | null | undefined)[]) {
  const ids = paths.map(driveIdOf).filter(Boolean) as string[];
  if (!ids.length || !driveConfigured) return;
  await call({ action: "delete", ids }).catch(() => null);
}
