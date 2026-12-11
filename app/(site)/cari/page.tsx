import type { Metadata } from "next";
import Link from "next/link";
import { getEntries } from "@/lib/data";
import { formatRange } from "@/lib/format";
import { norm, searchEntries, snippet } from "@/lib/search";
import { KIND_LABEL } from "@/lib/types";

export const metadata: Metadata = { title: "Cari", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ q?: string }> };

/** Tandai kata yang cocok dengan <mark>, tanpa menyuntikkan HTML. */
function Hi({ text, q }: { text: string; q: string }) {
  const words = norm(q).split(/\s+/).filter((w) => w.length >= 2);
  if (!words.length) return <>{text}</>;
  const n = norm(text);
  const marks: [number, number][] = [];
  for (const w of words) {
    let i = n.indexOf(w);
    while (i >= 0) {
      marks.push([i, i + w.length]);
      i = n.indexOf(w, i + w.length);
    }
  }
  if (!marks.length) return <>{text}</>;
  marks.sort((a, b) => a[0] - b[0]);
  const out: React.ReactNode[] = [];
  let pos = 0;
  for (const [a, b] of marks) {
    if (a < pos) continue;
    out.push(text.slice(pos, a), <mark key={a}>{text.slice(a, b)}</mark>);
    pos = b;
  }
  out.push(text.slice(pos));
  return <>{out}</>;
}

export default async function CariPage({ searchParams }: Props) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const results = q ? searchEntries((await getEntries()).filter((e) => e.kind !== "testimoni"), q) : [];
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Cari</h1>
        <form action="/cari" role="search" className="search-form">
          <label htmlFor="cari-q" className="visually-hidden">
            Kata kunci
          </label>
          <input id="cari-q" type="search" name="q" defaultValue={q} placeholder="Contoh: literasi, Google, 2023, narasumber" autoFocus={!q} enterKeyHint="search" />
          <button className="btn btn-blue">Cari</button>
        </form>
      </header>
      {q && (
        <p className="muted" role="status" style={{ marginTop: 0 }}>
          {results.length ? `${results.length} hasil untuk “${q}”` : `Tidak ada hasil untuk “${q}”. Coba kata lain yang lebih umum.`}
        </p>
      )}
      {results.length > 0 && (
        <ul className="list search-results">
          {results.map((e) => {
            const sub = [e.kind === "publikasi" ? e.publisher : e.institution].filter(Boolean).join(", ");
            const snip = snippet(e.description, q);
            return (
              <li key={e.id}>
                <span className="when">
                  {KIND_LABEL[e.kind]}
                  <br />
                  {formatRange(e)}
                </span>
                <span className="what">
                  <Link href={`/entri/${e.id}`}>
                    <strong>
                      <Hi text={e.title} q={q} />
                    </strong>
                  </Link>
                  {sub && (
                    <span>
                      <Hi text={sub} q={q} />
                    </span>
                  )}
                  {snip && (
                    <span className="search-snip">
                      <Hi text={snip} q={q} />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <div style={{ height: 48 }} />
    </div>
  );
}
