"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Item = { href: string; label: string; icon: string; badge?: number };

const I = {
  dash: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  plus: "M12 5v14M5 12h14",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  upload: "M12 4v11M7 10l5 5 5-5M5 20h14",
  quote: "M5 5h14v10H9l-4 4z",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  card: "M3 6h18v12H3zM7 10h5M7 14h3M15 10h2v4h-2z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  chart: "M5 20V10M12 20V4M19 20v-7",
  out: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  ext: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6 6 18",
};

function Ico({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/**
 * Kerangka panel kelola: sidebar menu (desktop tetap, HP sebagai laci) + bilah atas.
 * Menu bawah di HP (AdminNav mobile) tetap ada untuk akses satu ketukan.
 */
export function AdminShell({
  name,
  photo,
  badges,
  signOut,
  children,
}: {
  name: string;
  photo: string | null;
  badges: { undangan: number; testimoni: number };
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Utama",
      items: [
        { href: "/admin", label: "Dasbor", icon: I.dash },
        { href: "/admin/entri/baru", label: "Entri baru", icon: I.plus },
      ],
    },
    {
      title: "Konten",
      items: [
        { href: "/admin/profil", label: "Profil dan foto", icon: I.user },
        { href: "/admin/impor", label: "Impor banyak", icon: I.upload },
        { href: "/admin/testimoni", label: "Testimoni", icon: I.quote, badge: badges.testimoni },
      ],
    },
    {
      title: "Bagikan",
      items: [
        { href: "/admin/tautan", label: "Tautan CV khusus", icon: I.link },
        { href: "/admin/kartu", label: "Kartu nama", icon: I.card },
        { href: "/admin/undangan", label: "Undangan", icon: I.mail, badge: badges.undangan },
      ],
    },
    { title: "Laporan", items: [{ href: "/admin/statistik", label: "Statistik", icon: I.chart }] },
  ];

  const active = (href: string) => {
    if (href === "/admin") return path === "/admin" || (path.startsWith("/admin/entri/") && path !== "/admin/entri/baru");
    return path === href || path.startsWith(`${href}/`);
  };
  const current = groups.flatMap((g) => g.items).find((x) => active(x.href));

  // Tutup laci saat pindah halaman; Esc menutup; fokus masuk ke laci saat dibuka
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={`adm${open ? " is-open" : ""}`}>
      <aside className="adm-side" id="adm-side" aria-label="Menu panel kelola">
        <div className="adm-side-top">
          <Link href="/admin" className="adm-brand">
            <span className="brand-mark" aria-hidden="true" />
            <span>
              <strong>Panel kelola</strong>
              <small>Portofolio {name}</small>
            </span>
          </Link>
          <button ref={closeBtn} type="button" className="adm-close icon-btn" onClick={() => setOpen(false)} aria-label="Tutup menu">
            <Ico d={I.close} />
          </button>
        </div>
        <div className="adm-me">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={40} height={40} />
          ) : (
            <span className="adm-me-initial" aria-hidden="true">
              {name.charAt(0)}
            </span>
          )}
          <span>
            <strong>{name}</strong>
            <small>Pengelola</small>
          </span>
        </div>
        <nav className="adm-nav">
          {groups.map((g) => (
            <div key={g.title} className="adm-group">
              <p className="adm-group-title">{g.title}</p>
              <ul>
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} aria-current={active(it.href) ? "page" : undefined}>
                      <Ico d={it.icon} />
                      <span>{it.label}</span>
                      {!!it.badge && (
                        <span className="adm-badge" aria-label={`${it.badge} baru`}>
                          {it.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noopener">
            <Ico d={I.ext} size={18} />
            <span>Lihat situs</span>
          </a>
          <form action={signOut}>
            <button type="submit">
              <Ico d={I.out} size={18} />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </aside>
      <button type="button" className="adm-backdrop" aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} />

      <div className="adm-body">
        <header className="adm-top">
          <button type="button" className="adm-menu icon-btn" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open} aria-controls="adm-side">
            <Ico d={I.menu} />
          </button>
          <span className="adm-crumb">
            <span className="adm-crumb-root">Panel kelola</span>
            {current && current.href !== "/admin" && (
              <>
                <span aria-hidden="true"> / </span>
                <strong>{current.label}</strong>
              </>
            )}
          </span>
          <span className="adm-top-actions">
            <a href="/" target="_blank" rel="noopener" className="btn btn-ghost btn-small adm-hide-sm">
              Lihat situs
            </a>
            <Link href="/admin/entri/baru" className="btn btn-blue btn-small">
              + Entri baru
            </Link>
          </span>
        </header>
        <main className="admin-main adm-main">{children}</main>
      </div>
    </div>
  );
}
