"use client";
import { useState, type KeyboardEvent } from "react";
import { browserClient } from "@/lib/supabase/browser";

type Mode = "masuk" | "lupa";
type Status = { kind: "idle" | "busy" | "error" | "ok"; text?: string };

function Icon({ d }: { d: string }) {
  return (
    <svg className="auth-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const MAIL = "M4 6h16v12H4zM4 7l8 6 8-6";
const LOCK = "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3";

/** Terjemahkan galat Supabase Auth ke bahasa yang jelas. */
function message(err: { message?: string; status?: number; code?: string }): string {
  const m = (err.message ?? "").toLowerCase();
  if (err.code === "invalid_credentials" || m.includes("invalid login")) return "Email atau kata sandi salah. Periksa lagi, lalu coba sekali lagi.";
  if (err.code === "email_not_confirmed") return "Email ini belum dikonfirmasi.";
  if (err.status === 429 || m.includes("rate")) return "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.";
  if (m.includes("fetch") || m.includes("network")) return "Tidak bisa terhubung. Periksa koneksi internet, lalu coba lagi.";
  return "Belum berhasil masuk. Coba lagi beberapa saat lagi.";
}

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("masuk");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [email, setEmail] = useState("");
  const busy = status.kind === "busy";
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);

  if (mode === "lupa") {
    return (
      <form
        className="auth-form"
        onSubmit={async (ev) => {
          ev.preventDefault();
          setStatus({ kind: "busy" });
          try {
            const { error } = await browserClient().auth.resetPasswordForEmail(email.trim(), {
              redirectTo: `${window.location.origin}/masuk/sandi-baru`,
            });
            if (error && error.status === 429) return setStatus({ kind: "error", text: message(error) });
          } catch {
            return setStatus({ kind: "error", text: message({ message: "network" }) });
          }
          // Jawaban sama untuk email terdaftar atau tidak, agar daftar akun tidak bisa ditebak
          setStatus({ kind: "ok", text: "Bila email ini terdaftar sebagai pengelola, tautan untuk mengganti kata sandi sudah dikirim. Periksa juga folder Spam." });
        }}
      >
        <p className="auth-sub" style={{ marginTop: 0 }}>
          Masukkan email pengelola. Kami kirimkan tautan untuk membuat kata sandi baru.
        </p>
        <div className="auth-field">
          <label htmlFor="email">Email</label>
          <div className="auth-input">
            <Icon d={MAIL} />
            <input id="email" type="email" required autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </div>
        </div>
        {status.text && (
          <p className={`auth-alert${status.kind === "ok" ? " is-ok" : ""}`} role={status.kind === "ok" ? "status" : "alert"}>
            {status.text}
          </p>
        )}
        <button className="btn btn-blue auth-submit" disabled={busy}>
          {busy ? <span className="auth-spin" aria-hidden="true" /> : null}
          {busy ? "Mengirim…" : "Kirim tautan"}
        </button>
        <button
          type="button"
          className="link-btn auth-link"
          onClick={() => {
            setMode("masuk");
            setStatus({ kind: "idle" });
          }}
        >
          ← Kembali ke halaman masuk
        </button>
      </form>
    );
  }

  return (
    <form
      className="auth-form"
      onSubmit={async (ev) => {
        ev.preventDefault();
        setStatus({ kind: "busy" });
        const f = new FormData(ev.currentTarget);
        try {
          const { error } = await browserClient().auth.signInWithPassword({ email: email.trim(), password: String(f.get("password") ?? "") });
          if (error) return setStatus({ kind: "error", text: message(error) });
          setStatus({ kind: "ok", text: "Berhasil. Membuka panel…" });
          window.location.assign("/admin");
        } catch {
          setStatus({ kind: "error", text: message({ message: "network" }) });
        }
      }}
    >
      <div className="auth-field">
        <label htmlFor="email">Email</label>
        <div className="auth-input">
          <Icon d={MAIL} />
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            aria-invalid={status.kind === "error" || undefined}
          />
        </div>
      </div>
      <div className="auth-field">
        <div className="auth-label-row">
          <label htmlFor="password">Kata sandi</label>
          <button
            type="button"
            className="link-btn auth-link"
            onClick={() => {
              setMode("lupa");
              setStatus({ kind: "idle" });
            }}
          >
            Lupa kata sandi?
          </button>
        </div>
        <div className="auth-input">
          <Icon d={LOCK} />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            onKeyUp={onKey}
            onKeyDown={onKey}
            aria-describedby={caps ? "caps" : undefined}
            aria-invalid={status.kind === "error" || undefined}
          />
          <button type="button" className="auth-eye" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
            {show ? (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-3 3.4M6.5 7.6C4.2 9.2 3 12 3 12s4 6 9 6a8.7 8.7 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            )}
          </button>
        </div>
        {caps && (
          <span id="caps" className="auth-caps" role="status">
            Caps Lock sedang aktif.
          </span>
        )}
      </div>
      {status.text && (
        <p className={`auth-alert${status.kind === "ok" ? " is-ok" : ""}`} role={status.kind === "ok" ? "status" : "alert"}>
          {status.text}
        </p>
      )}
      <button className="btn btn-blue auth-submit" disabled={busy || status.kind === "ok"}>
        {busy ? <span className="auth-spin" aria-hidden="true" /> : null}
        {busy ? "Memeriksa…" : "Masuk"}
      </button>
      <p className="auth-note">Hanya untuk pengelola situs. Sesi tetap aktif di perangkat ini sampai Anda keluar.</p>
    </form>
  );
}
