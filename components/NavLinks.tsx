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

export function NavLinks() {
  const path = usePathname();
  return (
    <>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </>
  );
}
