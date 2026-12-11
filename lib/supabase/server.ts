import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";

export const hasSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

/** Klien tanpa sesi: untuk halaman publik (bisa di-cache). */
export function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
}

/**
 * Klien berhak penuh, HANYA untuk tugas server tanpa login (cadangan otomatis).
 * Memakai SUPABASE_SECRET_KEY yang tidak pernah dikirim ke browser.
 */
export function secretClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Klien dengan sesi pengguna (cookie): untuk panel admin. */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // dipanggil dari Server Component: penyegaran sesi ditangani middleware
        }
      },
    },
  });
}

/**
 * Mengembalikan klien bila pengguna adalah admin; null bila bukan.
 * Cukup satu panggilan: fungsi am_i_admin dijalankan dengan token sesi, dan PostgREST
 * sudah memverifikasi token itu (token palsu/kedaluwarsa = anonim = bukan admin).
 * Sesi disegarkan oleh middleware untuk rute /admin. cache() menyatukan pemanggilan
 * dari layout dan halaman dalam satu permintaan.
 */
export const requireAdmin = cache(async () => {
  if (!hasSupabase) return null;
  const supabase = await sessionClient();
  const { data: isAdmin, error } = await supabase.rpc("am_i_admin");
  if (error || isAdmin !== true) return null;
  return { supabase };
});
