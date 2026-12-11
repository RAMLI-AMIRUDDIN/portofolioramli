"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Entri", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/admin/entri/baru", label: "Tambah", icon: "M12 5v14M5 12h14", primary: true },
  { href: "/admin/profil", label: "Profil", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" },
  { href: "/admin/tautan", label: "Tautan CV", icon: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" },
  { href: "/admin/undangan", label: "Undangan", icon: "M4 6h16v12H4zM4 7l8 6 8-6" },
  { href: "/admin/testimoni", label: "Testimoni", icon: "M5 5h14v10H9l-4 4z", desktopOnly: true },
  { href: "/admin/statistik", label: "Statistik", icon: "M5 20V10M12 20V4M19 20v-7", desktopOnly: true },
  { href: "/admin/impor", label: "Impor", icon: "M12 4v11M7 10l5 5 5-5M5 20h14", desktopOnly: true },
];

export function AdminNav({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <>
      {ITEMS.filter((i) => (mobile ? !("desktopOnly" in i) : !i.primary)).map((i) => (
        <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined} className={i.primary ? "tab-primary" : undefined}>
          {mobile && (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={i.icon} />
            </svg>
          )}
          <span>{i.label}</span>
        </Link>
      ))}
    </>
  );
}
