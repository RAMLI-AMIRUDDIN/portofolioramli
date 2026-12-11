"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  return (
    <form
      className="form"
      style={{ marginTop: 24 }}
      onSubmit={async (ev) => {
        ev.preventDefault();
        setState("sending");
        const email = String(new FormData(ev.currentTarget).get("email") ?? "").trim();
        const { error } = await browserClient().auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/auth/callback` },
        });
        setState(error ? "error" : "sent");
      }}
    >
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" />
      </div>
      {state === "sent" && <p className="notice">Tautan masuk terkirim. Buka email Anda dan ketuk tautannya dari perangkat ini.</p>}
      {state === "error" && <p className="notice error">Tautan belum terkirim. Periksa alamat email, atau tunggu satu menit lalu coba lagi.</p>}
      <div>
        <button className="btn btn-blue" disabled={state === "sending"}>
          {state === "sending" ? "Mengirim…" : "Kirim tautan masuk"}
        </button>
      </div>
    </form>
  );
}
