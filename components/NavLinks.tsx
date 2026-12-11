"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/pencapaian", label: "Pencapaian" },
  { href: "/buku", label: "Buku" },
  { href: "/pembicara", label: "Pembicara" },
  { href: "/cv", label: "Riwayat hidup" },
];

export function NavLinks({ media = false, galeri = false }: { media?: boolean; galeri?: boolean }) {
  const path = usePathname();
  // Galeri dan Media hanya muncul bila sudah ada isinya
  const extra = [galeri && { href: "/galeri", label: "Galeri" }, media && { href: "/media", label: "Media" }].filter(Boolean) as typeof LINKS;
  const links = [...LINKS.slice(0, 4), ...extra, ...LINKS.slice(4)];
  return (
    <>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </>
  );
}
