import type { Metadata } from "next";
import { getProfile } from "@/lib/data";
import { hasSupabase, publicClient } from "@/lib/supabase/server";
import { TestimoniForm } from "@/components/TestimoniForm";

export const metadata: Metadata = { title: "Tulis testimoni", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export default async function TestimoniPage({ params }: Props) {
  const { token } = await params;
  const p = await getProfile();
  let ok = false;
  if (hasSupabase && /^[a-f0-9]{32,}$/.test(token)) {
    const { data } = await publicClient().rpc("testimonial_link_info", { p_token: token });
    ok = !!data;
  }
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Testimoni untuk {p.short_name}</h1>
        {ok ? (
          <p style={{ maxWidth: "60ch" }}>
            Terima kasih sudah bersedia. Ceritakan singkat pengalaman Anda bekerja sama atau belajar bersama {p.short_name}. Testimoni akan dibaca dulu sebelum
            tampil di situs.
          </p>
        ) : (
          <p style={{ maxWidth: "60ch" }}>
            Tautan ini sudah tidak berlaku, dicabut, atau kuotanya penuh. Mintalah tautan baru kepada {p.short_name}.
          </p>
        )}
      </header>
      {ok && (
        <div style={{ maxWidth: 680, paddingBottom: 48 }}>
          <TestimoniForm token={token} name={p.short_name} />
        </div>
      )}
    </div>
  );
}
