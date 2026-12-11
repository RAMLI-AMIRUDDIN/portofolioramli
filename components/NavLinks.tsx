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

export function NavLinks({ media = false }: { media?: boolean }) {
  const path = usePathname();
  const links = media ? [...LINKS.slice(0, 4), { href: "/media", label: "Media" }, ...LINKS.slice(4)] : LINKS;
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
