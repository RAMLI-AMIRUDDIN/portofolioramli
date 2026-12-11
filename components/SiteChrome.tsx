import Link from "next/link";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader({
  name,
  media = false,
  galeri = false,
  darkToggle = false,
}: {
  name: string;
  media?: boolean;
  galeri?: boolean;
  darkToggle?: boolean;
}) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          {name}
        </Link>
        <nav className="nav" aria-label="Menu utama">
          <NavLinks media={media} galeri={galeri} />
        </nav>
        {darkToggle && <ThemeToggle />}
        <Link href="/cari" className="icon-btn" aria-label="Cari" title="Cari">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </Link>
        <Link href="/cv" className="btn btn-primary btn-small">
          Unduh CV
        </Link>
      </div>
      <nav className="mobile-nav" aria-label="Menu">
        <NavLinks media={media} galeri={galeri} />
      </nav>
      <span className="read-progress" aria-hidden="true" />
    </header>
  );
}

export function SiteFooter({ name, email, links = [] }: { name: string; email: string | null; links?: { label: string; url: string }[] }) {
  return (
    <>
      <footer className="site-footer">
        <div className="wrap">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <span style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {email && <a href={`mailto:${email}`}>{email}</a>}
            {links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener me">
                {l.label}
              </a>
            ))}
            <Link href="/bagikan">Bagikan</Link>
            <Link href="/admin">Kelola</Link>
          </span>
        </div>
      </footer>
      <Link href="/cv" className="btn btn-primary fab">
        Unduh CV
      </Link>
    </>
  );
}
