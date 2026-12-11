"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/**
 * Tombol kirim yang meminta konfirmasi lebih dulu, untuk tindakan yang tidak bisa dibatalkan.
 * Memakai jendela konfirmasi sendiri (<dialog>), bukan window.confirm bawaan peramban:
 * fokus awal di "Batal", Esc atau klik di luar menutup, lalu formulir dikirim dengan
 * tombol aslinya (formAction tetap berlaku).
 */
export function ConfirmButton({
  message,
  children,
  className = "btn btn-ghost btn-small",
  formAction,
  style,
  title,
  confirmLabel,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  formAction?: (fd: FormData) => void | Promise<void>;
  style?: CSSProperties;
  /** Judul jendela; bawaan diambil dari teks tombol */
  title?: string;
  /** Teks tombol konfirmasi; bawaan sama dengan teks tombol */
  confirmLabel?: string;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const confirmed = useRef(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const id = useId();
  const text = typeof children === "string" ? children : null;
  const danger = /hapus|cabut|keluar|buang/i.test(`${text ?? ""} ${message}`);
  // "Hapus entri ini? Tidak bisa dibatalkan." → judul "Hapus entri ini?", keterangan "Tidak bisa dibatalkan."
  const q = message.indexOf("?");
  const heading = title ?? (q > 0 ? message.slice(0, q + 1) : text ? `${text}?` : "Lanjutkan?");
  const body = title ? message : q > 0 ? message.slice(q + 1).trim() || "Tindakan ini tidak bisa dibatalkan." : message;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open, mounted]);

  const proceed = () => {
    setOpen(false);
    confirmed.current = true;
    const b = btn.current;
    // Kirim ulang lewat tombol asli agar formAction/nama/nilai tombol ikut terkirim
    b?.form?.requestSubmit(b);
  };

  return (
    <>
      <button
        ref={btn}
        className={className}
        style={style}
        formAction={formAction}
        onClick={(ev) => {
          if (confirmed.current) {
            confirmed.current = false;
            return;
          }
          ev.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </button>
      {mounted &&
        createPortal(
          <dialog
            ref={dlg}
            className="confirm-dlg"
            aria-labelledby={`${id}-t`}
            aria-describedby={`${id}-m`}
            onClose={() => setOpen(false)}
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false); // klik di latar
            }}
          >
            <div className="confirm-box">
              <span
                className={`confirm-ico${danger ? " is-danger" : ""}`}
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" width="24" height="24">
                  {danger ? (
                    <path
                      d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d="M12 8v5M12 16.5v.5M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
              </span>
              <div className="confirm-text">
                <h2 id={`${id}-t`}>{heading}</h2>
                <p id={`${id}-m`}>{body}</p>
              </div>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setOpen(false)}
                  autoFocus
                >
                  Batal
                </button>
                <button
                  type="button"
                  className={`btn ${danger ? "btn-danger" : "btn-blue"}`}
                  onClick={proceed}
                >
                  {confirmLabel ?? text ?? "Ya, lanjutkan"}
                </button>
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
