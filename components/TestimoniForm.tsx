"use client";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { sendTestimonial, type TestimoniState } from "@/app/actions/testimoni";

export function TestimoniForm({ token, name }: { token: string; name: string }) {
  const [state, action, pending] = useActionState<TestimoniState, FormData>(sendTestimonial, { ok: false, message: "" });
  // Waktu formulir dibuka (di perangkat pengunjung) untuk menyaring bot yang mengirim terlalu cepat.
  // Disimpan di state agar ikut terkirim; mengubah .value lewat ref tidak bertahan saat React mengirim formulir.
  const [openedAt, setOpenedAt] = useState("");
  // Isian terkendali agar teks tidak hilang bila pengiriman gagal (React mengosongkan isian tak-terkendali setelah aksi)
  const [v, setV] = useState({ name: "", role: "", message: "", consent: false });
  useEffect(() => setOpenedAt(String(Date.now())), []);
  // Dikirim lewat onSubmit (bukan prop action) agar React tidak mengosongkan formulir bila pengiriman gagal
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
  if (state.ok) {
    return (
      <p className="notice" role="status">
        Testimoni terkirim. Terima kasih banyak! {name} akan membacanya sebelum ditampilkan di situs.
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="form">
      <input type="hidden" name="token" value={token} />
      <div className="row">
        <div className="field">
          <label htmlFor="ts-name">Nama</label>
          <input id="ts-name" name="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} required minLength={2} maxLength={120} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="ts-role">Jabatan dan lembaga</label>
          <input id="ts-role" name="role" value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })} maxLength={160} placeholder="Contoh: Kepala SMP Negeri 28 Makassar" autoComplete="organization-title" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ts-msg">Testimoni</label>
        <span className="hint" id="ts-hint">
          2–4 kalimat sudah cukup: kegiatan apa, dan apa yang paling berkesan atau bermanfaat.
        </span>
        <textarea id="ts-msg" name="message" required minLength={20} maxLength={1500} aria-describedby="ts-hint ts-count" value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} />
        <span className="hint" id="ts-count" aria-live="polite">
          {v.message.length}/1500
        </span>
      </div>
      <label className="check">
        <input type="checkbox" name="consent" required checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} /> Saya setuju nama, jabatan, dan testimoni ini ditampilkan di situs portofolio {name}.
      </label>
      <input type="hidden" name="t" value={openedAt} />
      <div className="hp" aria-hidden="true">
        <label htmlFor="ts-web">Situs web</label>
        <input id="ts-web" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.message && (
        <p className="notice error" role="alert">
          {state.message}
        </p>
      )}
      <div>
        <button className="btn btn-blue" disabled={pending}>
          {pending ? "Mengirim…" : "Kirim testimoni"}
        </button>
      </div>
    </form>
  );
}
