"use server";
import { hasSupabase, publicClient } from "@/lib/supabase/server";

export type InviteState = { ok: boolean; message: string };

export async function sendInvitation(_prev: InviteState, form: FormData): Promise<InviteState> {
  // Jebakan bot: kolom tersembunyi harus kosong, dan formulir tidak diisi dalam < 3 detik
  if (String(form.get("website") ?? "").trim()) return { ok: true, message: "" };
  const openedAt = Number(form.get("t") ?? 0);
  if (!openedAt || Date.now() - openedAt < 3000) return { ok: true, message: "" };

  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max) || null;
  const row = {
    name: get("name", 120),
    organization: get("organization", 200),
    contact: get("contact", 160),
    event_date: get("event_date", 10),
    topic: get("topic", 300),
    message: get("message", 2000),
  };
  if (!row.name || row.name.length < 2) return { ok: false, message: "Isi nama Anda." };
  if (!row.contact || row.contact.length < 5) return { ok: false, message: "Isi email atau nomor WhatsApp agar bisa dibalas." };
  if (row.event_date && !/^\d{4}-\d{2}-\d{2}$/.test(row.event_date)) row.event_date = null;

  if (!hasSupabase) return { ok: false, message: "Formulir aktif setelah database tersambung." };
  const { error } = await publicClient().from("invitations").insert(row);
  if (error) return { ok: false, message: "Undangan belum terkirim. Coba lagi beberapa saat lagi." };
  await notifyOwner(row);
  return { ok: true, message: "" };
}

/**
 * Email pemberitahuan ke pengelola lewat Resend. Aktif hanya bila RESEND_API_KEY
 * dan NOTIFY_EMAIL diisi di Vercel. Kegagalan email tidak menggagalkan undangan.
 */
async function notifyOwner(row: Record<string, string | null>) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return;
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const text = [
    `Undangan narasumber baru dari ${row.name}${row.organization ? `, ${row.organization}` : ""}.`,
    "",
    `Kontak: ${row.contact}`,
    row.event_date ? `Tanggal kegiatan: ${row.event_date}` : null,
    row.topic ? `Tema: ${row.topic}` : null,
    row.message ? `\nPesan:\n${row.message}` : null,
    "",
    site ? `Buka di panel: ${site}/admin/undangan` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || "Portofolio <onboarding@resend.dev>",
        to: [to],
        subject: `Undangan narasumber: ${row.name}`,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // diabaikan: undangan sudah tersimpan dan tampil di panel
  }
}
