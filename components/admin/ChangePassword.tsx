"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export function ChangePassword() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="form"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const f = new FormData(form);
        const a = String(f.get("pw1") ?? "");
        const b = String(f.get("pw2") ?? "");
        if (a.length < 10) return setMsg({ ok: false, text: "Kata sandi minimal 10 karakter." });
        if (a !== b) return setMsg({ ok: false, text: "Kedua isian kata sandi belum sama." });
        setBusy(true);
        const { error } = await browserClient().auth.updateUser({ password: a });
        setBusy(false);
        if (error) return setMsg({ ok: false, text: `Kata sandi belum berubah: ${error.message}` });
        form.reset();
        setMsg({ ok: true, text: "Kata sandi berhasil diganti. Pakai kata sandi baru ini saat masuk berikutnya." });
      }}
    >
      <div className="row">
        <div className="field">
          <label htmlFor="pw1">Kata sandi baru</label>
          <input id="pw1" name="pw1" type="password" required minLength={10} autoComplete="new-password" />
          <span className="hint">Minimal 10 karakter. Gabungkan kata yang mudah Anda ingat dengan angka.</span>
        </div>
        <div className="field">
          <label htmlFor="pw2">Ulangi kata sandi baru</label>
          <input id="pw2" name="pw2" type="password" required minLength={10} autoComplete="new-password" />
        </div>
      </div>
      {msg && <p className={`notice${msg.ok ? "" : " error"}`}>{msg.text}</p>}
      <div>
        <button className="btn btn-blue" disabled={busy}>
          {busy ? "Menyimpan…" : "Ganti kata sandi"}
        </button>
      </div>
    </form>
  );
}
