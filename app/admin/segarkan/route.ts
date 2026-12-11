import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/server";

// Dipanggil setelah unggah foto dari browser agar halaman publik ikut diperbarui.
export async function POST() {
  if (!(await requireAdmin())) return new Response("Tidak diizinkan", { status: 403 });
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
