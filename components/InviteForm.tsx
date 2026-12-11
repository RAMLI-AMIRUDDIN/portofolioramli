"use client";
import { useActionState, useEffect, useRef } from "react";
import { sendInvitation, type InviteState } from "@/app/actions/invite";

export function InviteForm() {
  const [state, action, pending] = useActionState<InviteState, FormData>(sendInvitation, { ok: false, message: "" });
  // Waktu formulir dibuka (diisi di perangkat pengunjung) untuk menyaring bot yang mengirim terlalu cepat
  const openedAt = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (openedAt.current) openedAt.current.value = String(Date.now());
  }, []);
  if (state.ok) {
    return <p className="notice">Undangan terkirim. Terima kasih, saya akan membalas lewat kontak yang Anda cantumkan.</p>;
  }
  return (
    <form action={action} className="form" noValidate={false}>
      <div className="row">
        <div className="field">
          <label htmlFor="inv-name">Nama</label>
          <input id="inv-name" name="name" required minLength={2} maxLength={120} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="inv-org">Lembaga</label>
          <input id="inv-org" name="organization" maxLength={200} autoComplete="organization" />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="inv-contact">Email atau WhatsApp</label>
          <input id="inv-contact" name="contact" required minLength={5} maxLength={160} />
        </div>
        <div className="field">
          <label htmlFor="inv-date">Tanggal kegiatan</label>
          <input id="inv-date" name="event_date" type="date" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="inv-topic">Tema atau materi</label>
        <input id="inv-topic" name="topic" maxLength={300} />
      </div>
      <div className="field">
        <label htmlFor="inv-msg">Pesan</label>
        <textarea id="inv-msg" name="message" maxLength={2000} />
      </div>
      <input type="hidden" name="t" ref={openedAt} defaultValue="" />
      <div className="hp" aria-hidden="true">
        <label htmlFor="inv-web">Situs web</label>
        <input id="inv-web" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.message && <p className="notice error">{state.message}</p>}
      <div>
        <button className="btn btn-blue" disabled={pending}>
          {pending ? "Mengirim…" : "Kirim undangan"}
        </button>
      </div>
    </form>
  );
}
