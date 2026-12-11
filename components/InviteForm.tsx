"use client";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { sendInvitation, type InviteState } from "@/app/actions/invite";

export function InviteForm() {
  const [state, action, pending] = useActionState<InviteState, FormData>(sendInvitation, { ok: false, message: "" });
  // Waktu formulir dibuka (diisi di perangkat pengunjung) untuk menyaring bot yang mengirim terlalu cepat
  // Disimpan di state agar ikut terkirim; mengubah .value lewat ref tidak bertahan saat React mengirim formulir.
  const [openedAt, setOpenedAt] = useState("");
  useEffect(() => setOpenedAt(String(Date.now())), []);
  // Dikirim lewat onSubmit (bukan prop action) agar React tidak mengosongkan formulir bila pengiriman gagal
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
  // Isian terkendali agar teks tidak hilang bila pengiriman gagal
  const [v, setV] = useState<Record<string, string>>({});
  const bind = (k: string) => ({ name: k, value: v[k] ?? "", onChange: (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value })) });
  if (state.ok) {
    return <p className="notice">Undangan terkirim. Terima kasih, saya akan membalas lewat kontak yang Anda cantumkan.</p>;
  }
  return (
    <form onSubmit={submit} className="form">
      <div className="row">
        <div className="field">
          <label htmlFor="inv-name">Nama</label>
          <input id="inv-name" {...bind("name")} required minLength={2} maxLength={120} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="inv-org">Lembaga</label>
          <input id="inv-org" {...bind("organization")} maxLength={200} autoComplete="organization" />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="inv-contact">Email atau WhatsApp</label>
          <input id="inv-contact" {...bind("contact")} required minLength={5} maxLength={160} />
        </div>
        <div className="field">
          <label htmlFor="inv-date">Tanggal kegiatan</label>
          <input id="inv-date" {...bind("event_date")} type="date" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="inv-topic">Tema atau materi</label>
        <input id="inv-topic" {...bind("topic")} maxLength={300} />
      </div>
      <div className="field">
        <label htmlFor="inv-msg">Pesan</label>
        <textarea id="inv-msg" {...bind("message")} maxLength={2000} />
      </div>
      <input type="hidden" name="t" value={openedAt} />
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
