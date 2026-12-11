"use client";

/** Tombol kirim yang meminta konfirmasi lebih dulu, untuk tindakan yang tidak bisa dibatalkan. */
export function ConfirmButton({
  message,
  children,
  className = "btn btn-ghost btn-small",
  formAction,
  style,
}: {
  message: string;
  children: React.ReactNode;
  className?: string;
  formAction?: (fd: FormData) => void | Promise<void>;
  style?: React.CSSProperties;
}) {
  return (
    <button
      className={className}
      style={style}
      formAction={formAction}
      onClick={(ev) => {
        if (!window.confirm(message)) ev.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
