import Link from "next/link";
import { Highlights, ProfileLinks, Shelf, SimpleList, Testimonials, Timeline, PatentList } from "@/components/Blocks";
import { InviteForm } from "@/components/InviteForm";
import { MediaList } from "@/components/MediaList";
import { AutoSlider } from "@/components/AutoSlider";
import { HeroPhotos } from "@/components/HeroPhotos";
import { Gallery } from "@/components/Gallery";
import { collectPhotos } from "@/lib/gallery";
import { countSummary, getEntries, getProfile } from "@/lib/data";
import { absoluteUrl, siteUrl } from "@/lib/format";
import type { Entry } from "@/lib/types";

const DEFAULT_SECTIONS = ["sorotan", "garis_waktu", "buku", "paten", "pembicara", "praktik_baik", "karya_digital", "galeri", "media", "sertifikasi", "testimoni", "undangan"];

function splitName(full: string) {
  const i = full.indexOf(",");
  return i === -1 ? { name: full, degrees: "" } : { name: full.slice(0, i), degrees: full.slice(i + 1).trim() };
}

export default async function Home() {
  const [p, all] = await Promise.all([getProfile(), getEntries()]);
  const { name, degrees } = splitName(p.full_name);
  const stats = countSummary(all);
  const sections = p.sections?.length ? p.sections : DEFAULT_SECTIONS;
  const featured = all.filter((e) => e.featured && e.kind !== "testimoni").slice(0, 6);
  const books = all.filter((e) => e.kind === "publikasi" && (e.category === "Buku" || e.category === "Editor"));
  const talks = all.filter((e) => e.kind === "pembicara").slice(0, 4);
  const milestones = all.filter(
    (e) =>
      (e.featured && e.kind !== "testimoni") ||
      e.kind === "penghargaan" ||
      (e.kind === "pengalaman" && e.start_date) ||
      (e.kind === "pendidikan" && e.tags.length > 0)
  );
  const practice = all.filter((e) => e.kind === "praktik_baik").slice(0, 6);
  const digital = all.filter((e) => e.kind === "karya_digital").slice(0, 6);
  const certs = all.filter((e) => e.kind === "sertifikasi");
  const quotes = all.filter((e) => e.kind === "testimoni" && e.description);
  const skills = all.filter((e) => e.kind === "keahlian");
  const media = all.filter((e) => e.kind === "media").slice(0, 3);
  const photos = collectPhotos(all);
  const patents = all.filter((e) => e.kind === "paten");

  const blocks: Record<string, React.ReactNode> = {
    sorotan: featured.length > 0 && (
      <section className="section" key="sorotan" aria-labelledby="h-sorotan">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-sorotan">Sorotan</h2>
            <Link className="see-all" href="/pencapaian">
              Semua pencapaian
            </Link>
          </div>
          <Highlights entries={featured} />
        </div>
      </section>
    ),
    garis_waktu: (
      <section className="section band" key="garis_waktu" aria-labelledby="h-perjalanan">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="h-perjalanan">Perjalanan</h2>
              <p>Tonggak pendidikan, pekerjaan, dan karya dari tahun ke tahun.</p>
            </div>
          </div>
          <Timeline entries={milestones} />
        </div>
      </section>
    ),
    buku: books.length > 0 && (
      <section className="section" key="buku" aria-labelledby="h-buku">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-buku">Buku</h2>
            <Link className="see-all" href="/buku">
              Semua {books.length} buku
            </Link>
          </div>
          <AutoSlider label="Buku">
            <Shelf books={books} />
          </AutoSlider>
        </div>
      </section>
    ),
    paten: patents.length > 0 && (
      <section className="section" key="paten" aria-labelledby="h-paten">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-paten">Paten dan HKI</h2>
            <Link className="see-all" href="/pencapaian?jenis=paten">
              Semua {patents.length}
            </Link>
          </div>
          <PatentList entries={patents.slice(0, 6)} />
        </div>
      </section>
    ),
    pembicara: talks.length > 0 && (
      <section className="section" key="pembicara" aria-labelledby="h-pembicara">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-pembicara">Pembicara dan narasumber</h2>
            <Link className="see-all" href="/pembicara">
              Semua kegiatan
            </Link>
          </div>
          <SimpleList entries={talks} />
        </div>
      </section>
    ),
    praktik_baik: practice.length > 0 && (
      <section className="section" key="praktik_baik" aria-labelledby="h-praktik">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-praktik">Praktik baik pembelajaran</h2>
          </div>
          <Highlights entries={practice} />
        </div>
      </section>
    ),
    karya_digital: digital.length > 0 && (
      <section className="section" key="karya_digital" aria-labelledby="h-digital">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-digital">Karya digital</h2>
          </div>
          <Highlights entries={digital} />
        </div>
      </section>
    ),
    sertifikasi: (certs.length > 0 || skills.length > 0) && (
      <section className="section band" key="sertifikasi" aria-labelledby="h-sertifikasi">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-sertifikasi">Sertifikasi dan keahlian</h2>
          </div>
          <ul className="chips" style={{ marginBottom: 16 }}>
            {certs.map((c: Entry) => (
              <li key={c.id} style={{ background: "var(--yellow-soft)" }}>
                {c.title}
              </li>
            ))}
          </ul>
          <ul className="chips">
            {skills.map((s) => (
              <li key={s.id}>{s.title}</li>
            ))}
          </ul>
        </div>
      </section>
    ),
    galeri: photos.length > 0 && (
      <section className="section" key="galeri" aria-labelledby="h-galeri">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-galeri">Galeri kegiatan</h2>
            <Link className="see-all" href="/galeri">
              Semua foto ({photos.length})
            </Link>
          </div>
          <Gallery items={photos.slice(0, 8)} title="Galeri kegiatan" album />
        </div>
      </section>
    ),
    media: media.length > 0 && (
      <section className="section" key="media" aria-labelledby="h-media">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-media">Media dan liputan</h2>
            <Link className="see-all" href="/media">
              Semua liputan
            </Link>
          </div>
          <MediaList entries={media} />
        </div>
      </section>
    ),
    testimoni: quotes.length > 0 && (
      <section className="section" key="testimoni" aria-labelledby="h-testimoni">
        <div className="wrap">
          <div className="section-head">
            <h2 id="h-testimoni">Kata mereka</h2>
          </div>
          <Testimonials entries={quotes} />
        </div>
      </section>
    ),
    undangan: (
      <section className="section" key="undangan" id="undang" aria-labelledby="h-undang">
        <div className="wrap invite">
          <div>
            <h2 id="h-undang" style={{ fontSize: "clamp(1.6rem,3.4vw,2.2rem)" }}>
              Undang sebagai narasumber
            </h2>
            <p className="muted" style={{ marginTop: 10 }}>
              Untuk pelatihan guru, literasi digital, kepenulisan, atau bimbingan dan konseling. Isi formulir, dan
              balasan dikirim ke kontak yang Anda cantumkan.
            </p>
          </div>
          <InviteForm />
        </div>
      </section>
    ),
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    honorificSuffix: degrees || undefined,
    jobTitle: p.headline,
    description: p.summary,
    url: siteUrl(),
    image: absoluteUrl(p.photo_url),
    email: p.email_public ? `mailto:${p.email_public}` : undefined,
    address: p.city ? { "@type": "PostalAddress", addressRegion: p.city, addressCountry: "ID" } : undefined,
    sameAs: p.links?.map((l) => l.url),
    alumniOf: all
      .filter((e) => e.kind === "pendidikan" && e.tags.length > 0 && e.institution)
      .map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>{name}</h1>
            {degrees && <p className="credentials">{degrees}</p>}
            <p className="lead">{p.headline}. {p.summary}</p>
            <p className="facts">
              Menulis dan menyunting <strong><span data-count={stats.books}>{stats.books}</span> buku</strong>, mengisi{" "}
              <strong><span data-count={stats.talks}>{stats.talks}</span> kegiatan</strong> sebagai
              pemateri dan narasumber
              {stats.years ? (
                <>
                  , dan mendidik selama <strong><span data-count={stats.years}>{stats.years}</span> tahun</strong>
                </>
              ) : null}
              .
            </p>
            <div className="actions">
              <Link href="/cv" className="btn btn-primary">
                Unduh CV
              </Link>
              <Link href="/pencapaian" className="btn btn-ghost">
                Lihat pencapaian
              </Link>
            </div>
            <ProfileLinks links={p.links} />
          </div>
          <div className="portrait">
            {p.photo_url ? (
              <HeroPhotos urls={p.photo_urls?.length ? p.photo_urls : [p.photo_url]} alt={`Foto ${p.short_name}`} />
            ) : (
              <span className="portrait-fallback" aria-hidden="true">
                {p.short_name.charAt(0)}
              </span>
            )}
          </div>
        </div>
      </section>
      {sections.map((s) => blocks[s]).filter(Boolean)}
    </>
  );
}
