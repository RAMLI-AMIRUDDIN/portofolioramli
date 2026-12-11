import Link from "next/link";
import { handleOf } from "@/lib/social";
import { formatRange, yearOf } from "@/lib/format";
import { KIND_LABEL, type Entry } from "@/lib/types";

export function entryHref(e: Entry) {
  return e.id.startsWith("seed-") ? undefined : `/entri/${e.id}`;
}

function Maybe({ href, className, children }: { href?: string; className: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

function subline(e: Entry) {
  if (e.kind === "publikasi") return [e.category, e.publisher].filter(Boolean).join(", ");
  return e.institution ?? "";
}

/** Garis waktu per tahun, dengan foto kecil bila ada. */
export function Timeline({ entries }: { entries: Entry[] }) {
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    const key = e.is_current && !e.start_date ? "Kini" : String(yearOf(e) ?? "Lainnya");
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const rank = (k: string) => (k === "Kini" ? 1e5 : k === "Lainnya" ? -1 : Number(k));
  const ordered = [...groups.entries()].sort((a, b) => rank(b[0]) - rank(a[0]));
  return (
    <ol className="timeline">
      {ordered.map(([year, list]) => (
        <li key={year} className="tl-year">
          <span className="tl-year-label">{year}</span>
          <div className="tl-items">
            {list.map((e) => (
              <Maybe key={e.id} href={entryHref(e)} className="tl-item">
                <div>
                  <div className="kind">{KIND_LABEL[e.kind]}</div>
                  <h3>{e.title}</h3>
                  <div className="meta">
                    {[subline(e), formatRange(e)].filter(Boolean).join(", ")}
                    {e.evidence_url && <span className="proof">Berbukti</span>}
                  </div>
                </div>
                {e.media && e.media.length > 0 && (
                  <div className="tl-thumbs" aria-hidden="true">
                    {e.media.slice(0, 3).map((m) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={m.id} src={m.url} alt="" loading="lazy" />
                    ))}
                  </div>
                )}
              </Maybe>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Highlights({ entries }: { entries: Entry[] }) {
  return (
    <div className="highlights">
      {entries.map((e) => (
        <Maybe key={e.id} href={entryHref(e)} className="highlight">
          {e.media?.[0]?.url && (
            <div className="thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.media[0].url} alt={e.media[0].caption ?? ""} loading="lazy" />
            </div>
          )}
          <span className="hl-icon" aria-hidden="true">
            {KIND_LABEL[e.kind].charAt(0)}
          </span>
          <span className="kind">{KIND_LABEL[e.kind]}</span>
          <h3>{e.title}</h3>
          <span className="meta">
            {[subline(e), formatRange(e)].filter(Boolean).join(", ")}
            {e.evidence_url && <span className="proof">Berbukti</span>}
          </span>
        </Maybe>
      ))}
    </div>
  );
}

export function BookCover({ e, i }: { e: Entry; i: number }) {
  return (
    <div className={`cover c${i % 4}`}>
      {e.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.cover_url} alt={`Sampul ${e.title}`} loading="lazy" />
      ) : (
        <>
          <span className="cover-t">{e.title.split(":")[0]}</span>
          <span className="cover-p">{e.publisher}</span>
        </>
      )}
    </div>
  );
}

export function Shelf({ books, grid = false }: { books: Entry[]; grid?: boolean }) {
  return (
    <div className={`shelf${grid ? " grid" : ""}`}>
      {books.map((b, i) => (
        <Maybe key={b.id} href={entryHref(b)} className="book">
          <BookCover e={b} i={i} />
          <div className="book-meta">
            <strong>{b.title}</strong>
            {formatRange(b)}
            {b.category === "Editor" && " · editor"}
            {b.pub_status === "proses" && (
              <>
                {" "}
                <span className="badge">Dalam proses</span>
              </>
            )}
          </div>
        </Maybe>
      ))}
    </div>
  );
}

export function SimpleList({ entries }: { entries: Entry[] }) {
  return (
    <ul className="list">
      {entries.map((e) => (
        <li key={e.id}>
          <span className="when">{formatRange(e)}</span>
          <span className="what">
            <strong>{entryHref(e) ? <Link href={entryHref(e)!}>{e.title}</Link> : e.title}</strong>
            <span>{[subline(e), e.level && `Tingkat ${e.level}`].filter(Boolean).join(", ")}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Testimonials({ entries }: { entries: Entry[] }) {
  return (
    <div className="quotes">
      {entries.map((e) => (
        <figure key={e.id} className="quote">
          <blockquote>{e.description}</blockquote>
          <figcaption>
            <strong>{e.title}</strong>
            {e.institution && <span>{e.institution}</span>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Media sosial dan tautan luar sebagai chip: nama platform + @nama (bila ada). */
export function ProfileLinks({ links, label = "Media sosial dan tautan" }: { links: { label: string; url: string }[]; label?: string }) {
  if (!links?.length) return null;
  return (
    <ul className="ext-links" aria-label={label}>
      {links.map((l) => {
        const h = handleOf(l);
        return (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener me" aria-label={`${l.label}${h ? ` ${h}` : ""} (membuka tab baru)`}>
              <span className="ext-name">{l.label}</span>
              {h && <span className="ext-handle">{h}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Kartu paten dan HKI: jenis, judul, nomor pendaftaran, pemegang, dan tahun. */
export function PatentList({ entries }: { entries: Entry[] }) {
  return (
    <ul className="patents">
      {entries.map((e) => (
        <li key={e.id} className="patent">
          <span className="patent-kind">{e.category ?? "HKI"}</span>
          <strong className="patent-title">{entryHref(e) ? <Link href={entryHref(e)!}>{e.title}</Link> : e.title}</strong>
          {e.doc_number && <span className="patent-no">No. {e.doc_number}</span>}
          <span className="patent-meta">{[e.institution, formatRange(e)].filter(Boolean).join(" · ")}</span>
        </li>
      ))}
    </ul>
  );
}

/** Kartu karya tulis non-buku (jurnal, esai) untuk slider. */
export function WritingCards({ entries }: { entries: Entry[] }) {
  return (
    <ul className="slide-track writing-track">
      {entries.map((e) => (
        <li key={e.id} className="writing-card">
          <span className="patent-kind">{e.category ?? "Tulisan"}</span>
          <strong>{entryHref(e) ? <Link href={entryHref(e)!}>{e.title}</Link> : e.title}</strong>
          <span className="patent-meta">{[e.publisher, formatRange(e)].filter(Boolean).join(" · ")}</span>
        </li>
      ))}
    </ul>
  );
}
