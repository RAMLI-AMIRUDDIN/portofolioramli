import Link from "next/link";
import { NavLinks } from "./NavLinks";

export function SiteHeader({ name }: { name: string }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          {name}
        </Link>
        <nav className="nav" aria-label="Menu utama">
          <NavLinks />
        </nav>
        <Link href="/cv" className="btn btn-primary btn-small">
          Unduh CV
        </Link>
      </div>
      <nav className="mobile-nav" aria-label="Menu">
        <NavLinks />
      </nav>
      <span className="read-progress" aria-hidden="true" />
    </header>
  );
}

export function SiteFooter({ name, email }: { name: string; email: string | null }) {
  return (
    <>
      <footer className="site-footer">
        <div className="wrap">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <span style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {email && <a href={`mailto:${email}`}>{email}</a>}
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
