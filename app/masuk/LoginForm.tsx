"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [show, setShow] = useState(false);
  return (
    <form
      className="form"
      style={{ marginTop: 24 }}
      onSubmit={async (ev) => {
        ev.preventDefault();
        setState("busy");
        const f = new FormData(ev.currentTarget);
        const { error } = await browserClient().auth.signInWithPassword({
          email: String(f.get("email") ?? "").trim(),
          password: String(f.get("password") ?? ""),
        });
        if (error) {
          setState("error");
          return;
        }
        window.location.assign("/admin");
      }}
    >
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="username" inputMode="email" />
      </div>
      <div className="field">
        <label htmlFor="password">Kata sandi</label>
        <input id="password" name="password" type={show ? "text" : "password"} required autoComplete="current-password" />
        <label className="check" style={{ fontWeight: 400, fontSize: "0.93rem" }}>
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Tampilkan kata sandi
        </label>
      </div>
      {state === "error" && <p className="notice error">Email atau kata sandi salah. Periksa lagi, lalu coba sekali lagi.</p>}
      <div>
        <button className="btn btn-blue" disabled={state === "busy"}>
          {state === "busy" ? "Memeriksa…" : "Masuk"}
        </button>
      </div>
    </form>
  );
}
