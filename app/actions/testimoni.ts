"use server";
import { hasSupabase, publicClient } from "@/lib/supabase/server";
import { notifyOwner, panelUrl } from "@/lib/notify";

export type TestimoniState = { ok: boolean; message: string };

export async function sendTestimonial(_prev: TestimoniState, form: FormData): Promise<TestimoniState> {
  // Jebakan bot: kolom tersembunyi harus kosong, dan formulir tidak diisi dalam < 3 detik
  if (String(form.get("website") ?? "").trim()) return { ok: true, message: "" };
  const openedAt = Number(form.get("t") ?? 0);
  if (!openedAt || Date.now() - openedAt < 3000) return { ok: true, message: "" };

  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  const token = get("token", 100);
  const name = get("name", 120);
  const role = get("role", 160);
  const message = get("message", 1500);
  if (name.length < 2) return { ok: false, message: "Isi nama Anda." };
  if (message.length < 20) return { ok: false, message: "Testimoni minimal 20 huruf, agar bermakna bagi pembaca." };
  if (form.get("consent") !== "on") return { ok: false, message: "Centang persetujuan agar testimoni boleh ditampilkan." };
  if (!hasSupabase) return { ok: false, message: "Formulir aktif setelah database tersambung." };

  const { data, error } = await publicClient().rpc("submit_testimonial", { p_token: token, p_name: name, p_role: role, p_message: message });
  if (error) return { ok: false, message: "Testimoni belum terkirim. Coba lagi beberapa saat lagi." };
  if (data !== true) return { ok: false, message: "Tautan ini sudah tidak berlaku atau kuotanya penuh. Mintalah tautan baru kepada pemiliknya." };

  await notifyOwner(`Testimoni baru dari ${name}`, [
    `Testimoni baru dari ${name}${role ? `, ${role}` : ""}:`,
    "",
    message,
    "",
    "Testimoni ini belum tampil sampai Anda setujui.",
    panelUrl("/admin/testimoni") && `Tinjau di panel: ${panelUrl("/admin/testimoni")}`,
  ]);
  return { ok: true, message: "" };
}
