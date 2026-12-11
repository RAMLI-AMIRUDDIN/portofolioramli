"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

/** Halaman tujuan tautan "Lupa kata sandi": tukar kode menjadi sesi, lalu simpan kata sandi baru. */
export function NewPasswordForm() {
  const [phase, setPhase] = useState<"cek" | "siap" | "gagal" | "simpan">("cek");
  const [err, setErr] = useState("");
  const [show, setShow] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    (async () => {
      let sb: ReturnType<typeof browserClient>;
      try {
        sb = browserClient();
      } catch {
        return setPhase("gagal");
      }
      if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        if (error) return setPhase("gagal");
        window.history.replaceState(null, "", "/masuk/sandi-baru");
        return setPhase("siap");
      }
      // Sudah punya sesi pemulihan (mis. halaman dimuat ulang)
      const { data } = await sb.auth.getSession();
      setPhase(data.session ? "siap" : "gagal");
    })();
  }, []);

  if (phase === "cek") return <p className="auth-sub">Memeriksa tautan…</p>;
  if (phase === "gagal")
    return (
      <>
        <p className="auth-alert" role="alert">
          Tautan ini sudah kedaluwarsa atau pernah dipakai. Minta tautan baru dari halaman masuk (Lupa kata sandi?), lalu buka dari peramban yang sama.
        </p>
        <Link className="btn btn-blue auth-submit" href="/masuk">
          Ke halaman masuk
        </Link>
      </>
    );

  return (
    <form
      className="auth-form"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const a = String(f.get("a") ?? "");
        const b = String(f.get("b") ?? "");
        if (a.length < 8) return setErr("Kata sandi minimal 8 karakter.");
        if (a !== b) return setErr("Kedua kata sandi tidak sama.");
        setErr("");
        setPhase("simpan");
        let error: { message: string } | null = null;
        let sb: ReturnType<typeof browserClient> | null = null;
        try {
          sb = browserClient();
          error = (await sb.auth.updateUser({ password: a })).error;
        } catch {
          error = { message: "network" };
        }
        if (error || !sb) {
          setPhase("siap");
          return setErr(error?.message.toLowerCase().includes("different") ? "Kata sandi baru harus berbeda dari yang lama." : "Kata sandi belum tersimpan. Coba lagi.");
        }
        await sb.auth.signOut();
        window.location.assign("/masuk?sandi=baru");
      }}
    >
      <p className="auth-sub" style={{ marginTop: 0 }}>
        Minimal 8 karakter. Gabungan huruf, angka, dan simbol lebih aman.
      </p>
      <div className="auth-field">
        <label htmlFor="a">Kata sandi baru</label>
        <div className="auth-input">
          <input id="a" name="a" type={show ? "text" : "password"} required minLength={8} autoComplete="new-password" autoFocus />
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor="b">Ulangi kata sandi baru</label>
        <div className="auth-input">
          <input id="b" name="b" type={show ? "text" : "password"} required minLength={8} autoComplete="new-password" />
        </div>
      </div>
      <label className="check" style={{ fontSize: "0.92rem" }}>
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Tampilkan kata sandi
      </label>
      {err && (
        <p className="auth-alert" role="alert">
          {err}
        </p>
      )}
      <button className="btn btn-blue auth-submit" disabled={phase === "simpan"}>
        {phase === "simpan" ? "Menyimpan…" : "Simpan kata sandi"}
      </button>
    </form>
  );
}
