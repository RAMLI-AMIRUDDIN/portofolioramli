import type { Metadata } from "next";
import Link from "next/link";
import { filterForVersion, getCvVersions, getEntries, getProfile } from "@/lib/data";
import { formatRange } from "@/lib/format";
import { CV_STYLES, KIND_LABEL, KIND_ORDER, NON_CV_KINDS, parseCvStyle } from "@/lib/types";

export const metadata: Metadata = { title: "Riwayat hidup" };

type Props = { searchParams: Promise<{ versi?: string; gaya?: string }> };

export default async function CvPage({ searchParams }: Props) {
  const { versi = "lengkap", gaya } = await searchParams;
  const style = parseCvStyle(gaya);
  const styleInfo = CV_STYLES.find((x) => x.value === style)!;
  const [p, all, versions] = await Promise.all([getProfile(), getEntries(), getCvVersions()]);
  const v = versions.find((x) => x.slug === versi) ?? versions[0];
  const entries = filterForVersion(all, v);

  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Riwayat hidup</h1>
        <p>Pilih versi sesuai keperluan, lalu unduh sebagai PDF.</p>
        <div className="cv-tools">
          <span className="cv-tools-label" id="lbl-versi">Versi</span>
          <div className="filters" role="group" aria-labelledby="lbl-versi" style={{ margin: 0 }}>
            {versions.map((x) => (
              <Link key={x.slug} href={`/cv?versi=${x.slug}&gaya=${style}`} className="filter" aria-current={x.slug === v?.slug ? "page" : undefined} scroll={false}>
                {x.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="cv-tools">
          <span className="cv-tools-label" id="lbl-gaya">Gaya PDF</span>
          <div className="filters" role="group" aria-labelledby="lbl-gaya" style={{ margin: 0 }}>
            {CV_STYLES.map((x) => (
              <Link key={x.value} href={`/cv?versi=${v?.slug ?? "lengkap"}&gaya=${x.value}`} className="filter" aria-current={x.value === style ? "true" : undefined} scroll={false} title={x.description}>
                {x.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="cv-tools">
          <a className="btn btn-primary" rel="nofollow" href={`/unduh/${v?.slug ?? "lengkap"}${style === "klasik" ? "" : `?gaya=${style}`}`}>
            Unduh PDF
          </a>
          <span className="muted cv-style-note">{styleInfo.description}</span>
        </div>
      </header>

      <article className="doc">
        <h1 style={{ fontSize: "clamp(1.6rem,4vw,2.2rem)" }}>{p.full_name}</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          {[p.headline, p.city, p.email_public].filter(Boolean).join(" | ")}
        </p>
        <p>{p.summary}</p>
        {KIND_ORDER.filter((k) => !NON_CV_KINDS.includes(k)).map((k) => {
          const list = entries.filter((e) => e.kind === k);
          if (!list.length) return null;
          if (k === "keahlian")
            return (
              <section key={k}>
                <h2>{KIND_LABEL[k]}</h2>
                <ul className="chips">
                  {list.map((e) => (
                    <li key={e.id}>{e.title}</li>
                  ))}
                </ul>
              </section>
            );
          return (
            <section key={k}>
              <h2>{KIND_LABEL[k]}</h2>
              <ul className="list" style={{ borderTop: 0 }}>
                {list.map((e) => (
                  <li key={e.id}>
                    <span className="when">{formatRange(e)}</span>
                    <span className="what">
                      <strong>{e.title}</strong>
                      <span>
                        {[k === "publikasi" ? e.publisher : e.institution, e.isbn && `ISBN ${e.isbn}`]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </article>
    </div>
  );
}
