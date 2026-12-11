"use server";
import { hasSupabase, publicClient } from "@/lib/supabase/server";

export type InviteState = { ok: boolean; message: string };

export async function sendInvitation(_prev: InviteState, form: FormData): Promise<InviteState> {
  // Jebakan bot: kolom tersembunyi harus kosong
  if (String(form.get("website") ?? "").trim()) return { ok: true, message: "" };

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
  return { ok: true, message: "" };
}
