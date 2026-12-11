import "server-only";
import path from "node:path";
import type { ReactElement } from "react";
import { Document, Font, Image, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { absoluteUrl, formatRange, siteUrl, storageUrl } from "@/lib/format";
import { driveGet, driveIdOf } from "@/lib/drive";
import { handleOf, socialLine } from "@/lib/social";
import {
  KIND_LABEL,
  KIND_ORDER,
  NON_CV_KINDS,
  type CvStyle,
  type CvVersion,
  type Entry,
  type EntryKind,
  type Profile,
  type ProfilePrivate,
  type ThemeName,
} from "@/lib/types";

/* ===== Huruf ===== */
const dir = path.join(process.cwd(), "lib/pdf/fonts");
const f = (n: string) => path.join(dir, n);
Font.register({
  family: "Public Sans",
  fonts: [
    { src: f("public-sans-latin-400-normal.woff") },
    { src: f("public-sans-latin-600-normal.woff"), fontWeight: 600 },
    { src: f("public-sans-latin-600-normal.woff"), fontWeight: 700 },
    { src: f("public-sans-latin-400-italic.woff"), fontStyle: "italic" },
  ],
});
Font.register({
  family: "Inter",
  fonts: [
    { src: f("inter-latin-400-normal.woff") },
    { src: f("inter-latin-600-normal.woff"), fontWeight: 600 },
    { src: f("inter-latin-700-normal.woff"), fontWeight: 700 },
    { src: f("inter-latin-400-italic.woff"), fontStyle: "italic" },
  ],
});
Font.register({ family: "Bricolage", src: f("bricolage-grotesque-latin-700-normal.woff"), fontWeight: 700 });
Font.register({ family: "Newsreader", src: f("newsreader-latin-600-normal.woff"), fontWeight: 600 });
Font.registerHyphenationCallback((w) => [w]);

/* ===== Palet PDF per tema situs (dibuat untuk kertas putih: tema gelap diterjemahkan ke warna cetak) ===== */
export interface Palette {
  accent: string; // judul dan nama
  accent2: string; // garis/aksen kedua
  soft: string; // latar kotak lembut
  onAccent: string; // teks di atas warna aksen
  onAccentMuted: string;
  display: string;
  displayWeight: 600 | 700;
  body: string;
}

export const PALETTES: Record<ThemeName, Palette> = {
  modern: { accent: "#174EA6", accent2: "#FBBC04", soft: "#FEF7E0", onAccent: "#FFFFFF", onAccentMuted: "#D2E3FC", display: "Bricolage", displayWeight: 700, body: "Public Sans" },
  elegan: { accent: "#1D2127", accent2: "#C99A06", soft: "#F6F0DC", onAccent: "#FFFFFF", onAccentMuted: "#D9D3C0", display: "Bricolage", displayWeight: 700, body: "Public Sans" },
  akademik: { accent: "#0D652D", accent2: "#1A73E8", soft: "#E6F4EA", onAccent: "#FFFFFF", onAccentMuted: "#CEEAD6", display: "Newsreader", displayWeight: 600, body: "Public Sans" },
  rumah: { accent: "#0743AD", accent2: "#F7D63A", soft: "#E6F1FF", onAccent: "#FFFFFF", onAccentMuted: "#CFE0FF", display: "Inter", displayWeight: 700, body: "Inter" },
  ruang: { accent: "#0954D9", accent2: "#F7D63A", soft: "#E6F1FF", onAccent: "#FFFFFF", onAccentMuted: "#CFE0FF", display: "Inter", displayWeight: 700, body: "Inter" },
};

const INK = "#202124";
const MUTED = "#5F6368";

export interface CvInput {
  profile: Profile;
  entries: Entry[];
  version?: CvVersion;
  privateInfo?: ProfilePrivate | null;
  /** Alamat situs yang dicetak di kaki halaman; bawaan NEXT_PUBLIC_SITE_URL */
  site?: string;
  /** Gaya tata letak; bawaan "klasik" */
  style?: CvStyle;
}

type PhotoData = { data: Buffer; format: "jpg" | "png" } | null;
type DocProps = CvInput & { photo: PhotoData; url: string; pal: Palette };

/* ===== Bantuan bersama ===== */
function sectionsOf(entries: Entry[], skip: EntryKind[] = []) {
  return KIND_ORDER.filter((k) => !NON_CV_KINDS.includes(k) && !skip.includes(k))
    .map((k) => ({ kind: k, label: KIND_LABEL[k], list: entries.filter((e) => e.kind === k) }))
    .filter((s) => s.list.length);
}

function subOf(e: Entry) {
  return [e.kind === "publikasi" ? e.publisher : e.institution, e.isbn && `ISBN ${e.isbn}`, e.doc_number && `No. ${e.doc_number}`, e.kind === "paten" && e.category, e.level && `Tingkat ${e.level}`]
    .filter(Boolean)
    .join(", ");
}

function titleOf(e: Entry) {
  return `${e.title}${e.pub_status === "proses" ? " (dalam proses)" : ""}`;
}

function tanggal(d: string | Date) {
  return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Makassar" });
}

function privateLines(pi?: ProfilePrivate | null): string[] {
  if (!pi) return [];
  return [
    pi.birth_place && pi.birth_date && `Tempat, tanggal lahir: ${pi.birth_place}, ${tanggal(pi.birth_date)}`,
    pi.phone && `Telepon/WhatsApp: ${pi.phone}`,
    pi.email_other && `Email lain: ${pi.email_other}`,
    pi.address_domicile && `Alamat: ${pi.address_domicile}`,
  ].filter(Boolean) as string[];
}

const bare = (u: string) => u.replace(/^https?:\/\//, "");

function docTitle(p: Profile, v?: CvVersion) {
  return `CV ${p.full_name}${v ? ` (${v.name})` : ""}`;
}

/* ===================================================================== */
/* 1. KLASIK — satu kolom, warna tema                                     */
/* ===================================================================== */
function Klasik({ profile: p, entries, version, privateInfo: pi, photo, url, pal }: DocProps) {
  const s = StyleSheet.create({
    page: { fontFamily: pal.body, fontSize: 9.5, color: INK, paddingTop: 40, paddingBottom: 48, paddingHorizontal: 46, lineHeight: 1.4 },
    head: { borderBottomWidth: 3, borderBottomColor: pal.accent2, paddingBottom: 12, marginBottom: 6, flexDirection: "row", alignItems: "flex-end" },
    headText: { flex: 1 },
    photo: { width: 66, height: 82, objectFit: "cover", borderRadius: 4, marginLeft: 16 },
    name: { fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 22, color: pal.accent, lineHeight: 1.2, marginBottom: 2 },
    headline: { fontSize: 11, fontWeight: 600, marginTop: 4 },
    contact: { color: MUTED, marginTop: 4 },
    summary: { marginTop: 10 },
    h2: { fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 12, color: pal.accent, marginTop: 16, marginBottom: 6 },
    row: { flexDirection: "row", marginBottom: 5 },
    when: { width: 112, color: MUTED, paddingRight: 8 },
    what: { flex: 1 },
    title: { fontWeight: 600 },
    sub: { color: MUTED },
    skills: { flexDirection: "row", flexWrap: "wrap" },
    skill: { marginRight: 12, marginBottom: 3 },
    footer: { position: "absolute", bottom: 22, left: 46, right: 46, flexDirection: "row", justifyContent: "space-between", color: MUTED, fontSize: 8 },
    privat: { marginTop: 8, padding: 8, backgroundColor: pal.soft, borderRadius: 4 },
  });
  const contact = [p.city, p.email_public, bare(url)].filter(Boolean).join("   |   ");
  const social = socialLine(p.links);
  const priv = privateLines(pi);
  return (
    <Document title={docTitle(p, version)} author={p.full_name} language="id">
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          <View style={s.headText}>
            <Text style={s.name}>{p.full_name}</Text>
            <Text style={s.headline}>{p.headline}</Text>
            <Text style={s.contact}>{contact}</Text>
            {social ? <Text style={s.contact}>{social}</Text> : null}
          </View>
          {photo && (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={photo} style={s.photo} />
          )}
        </View>
        {priv.length > 0 && (
          <View style={s.privat}>
            {priv.map((t) => (
              <Text key={t}>{t}</Text>
            ))}
          </View>
        )}
        <Text style={s.summary}>{p.summary}</Text>

        {sectionsOf(entries).map(({ kind, label, list }) => (
          <View key={kind}>
            <Text style={s.h2} minPresenceAhead={40}>
              {label}
            </Text>
            {kind === "keahlian" ? (
              <View style={s.skills}>
                {list.map((e) => (
                  <Text key={e.id} style={s.skill}>
                    • {e.title}
                  </Text>
                ))}
              </View>
            ) : (
              list.map((e) => {
                const sub = subOf(e);
                return (
                  <View key={e.id} style={s.row} wrap={false}>
                    <Text style={s.when}>{formatRange(e)}</Text>
                    <View style={s.what}>
                      <Text style={s.title}>{titleOf(e)}</Text>
                      {sub ? <Text style={s.sub}>{sub}</Text> : null}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        ))}

        <View style={s.footer} fixed>
          <Link src={url} style={{ color: MUTED, textDecoration: "none" }}>
            Versi terbaru: {bare(url)}
          </Link>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/* ===================================================================== */
/* 2. MODERN — dua kolom, panel samping berwarna tema                     */
/* ===================================================================== */
const SIDE = 176;
const SIDE_SKILLS_MAX = 18;

function Modern({ profile: p, entries, version, privateInfo: pi, photo, url, pal }: DocProps) {
  const s = StyleSheet.create({
    page: { fontFamily: pal.body, fontSize: 9.3, color: INK, paddingTop: 38, paddingBottom: 48, paddingLeft: SIDE + 26, paddingRight: 36, lineHeight: 1.4 },
    sideBg: { position: "absolute", top: 0, bottom: 0, left: 0, width: SIDE, backgroundColor: pal.accent },
    side: { position: "absolute", top: 38, left: 20, width: SIDE - 40, color: pal.onAccent },
    photo: { width: SIDE - 40, height: (SIDE - 40) * 1.2, objectFit: "cover", borderRadius: 6, marginBottom: 16 },
    sideH: { fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 10.5, color: pal.accent2, marginTop: 12, marginBottom: 5 },
    sideT: { fontSize: 8.6, color: pal.onAccent, marginBottom: 3 },
    sideMuted: { fontSize: 8.2, color: pal.onAccentMuted, marginBottom: 3 },
    name: { fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 24, color: pal.accent, lineHeight: 1.15 },
    headline: { fontSize: 11, fontWeight: 600, marginTop: 5 },
    bar: { width: 44, height: 4, backgroundColor: pal.accent2, marginTop: 10, marginBottom: 10, borderRadius: 2 },
    summary: { color: INK },
    h2: { fontFamily: pal.display, fontWeight: pal.displayWeight, fontSize: 12, color: pal.accent, marginTop: 16, marginBottom: 6, paddingBottom: 3, borderBottomWidth: 1, borderBottomColor: pal.soft },
    item: { marginBottom: 6 },
    itemTop: { flexDirection: "row", justifyContent: "space-between" },
    title: { fontWeight: 600, flex: 1, paddingRight: 8 },
    when: { color: MUTED, fontSize: 8.4, textAlign: "right", maxWidth: 120 },
    sub: { color: MUTED },
    footer: { position: "absolute", bottom: 22, left: SIDE + 26, right: 36, flexDirection: "row", justifyContent: "space-between", color: MUTED, fontSize: 8 },
  });
  const skills = entries.filter((e) => e.kind === "keahlian");
  const sideSkills = skills.slice(0, SIDE_SKILLS_MAX);
  const restSkills = skills.slice(SIDE_SKILLS_MAX);
  const priv = privateLines(pi);
  const contact = [p.city, p.email_public, bare(url)].filter(Boolean) as string[];
  return (
    <Document title={docTitle(p, version)} author={p.full_name} language="id">
      <Page size="A4" style={s.page}>
        <View style={s.sideBg} fixed />
        <View style={s.side}>
          {photo && (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={photo} style={s.photo} />
          )}
          <Text style={s.sideH}>Kontak</Text>
          {contact.map((t) => (
            <Text key={t} style={s.sideT}>
              {t}
            </Text>
          ))}
          {priv.map((t) => (
            <Text key={t} style={s.sideMuted}>
              {t}
            </Text>
          ))}
          {(p.links ?? []).length > 0 && <Text style={s.sideH}>Media sosial</Text>}
          {(p.links ?? []).map((l) => (
            <Text key={l.url} style={s.sideT}>
              {l.label}
              {handleOf(l) ? ` ${handleOf(l)}` : ""}
            </Text>
          ))}
          {sideSkills.length > 0 && <Text style={s.sideH}>{KIND_LABEL.keahlian}</Text>}
          {sideSkills.map((e) => (
            <Text key={e.id} style={s.sideT}>
              • {e.title}
            </Text>
          ))}
        </View>

        <Text style={s.name}>{p.full_name}</Text>
        <Text style={s.headline}>{p.headline}</Text>
        <View style={s.bar} />
        <Text style={s.summary}>{p.summary}</Text>

        {sectionsOf(entries, ["keahlian"]).map(({ kind, label, list }) => (
          <View key={kind}>
            <Text style={s.h2} minPresenceAhead={40}>
              {label}
            </Text>
            {list.map((e) => {
              const sub = subOf(e);
              return (
                <View key={e.id} style={s.item} wrap={false}>
                  <View style={s.itemTop}>
                    <Text style={s.title}>{titleOf(e)}</Text>
                    <Text style={s.when}>{formatRange(e)}</Text>
                  </View>
                  {sub ? <Text style={s.sub}>{sub}</Text> : null}
                </View>
              );
            })}
          </View>
        ))}
        {restSkills.length > 0 && (
          <View>
            <Text style={s.h2} minPresenceAhead={30}>
              Keahlian lainnya
            </Text>
            <Text>{restSkills.map((e) => e.title).join(" · ")}</Text>
          </View>
        )}

        <View style={s.footer} fixed>
          <Link src={url} style={{ color: MUTED, textDecoration: "none" }}>
            Versi terbaru: {bare(url)}
          </Link>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/* ===================================================================== */
/* 3. ATS — polos, satu kolom, huruf standar, tanpa foto dan warna        */
/* ===================================================================== */
function Ats({ profile: p, entries, version, privateInfo: pi, url }: DocProps) {
  const s = StyleSheet.create({
    page: { fontFamily: "Helvetica", fontSize: 10, color: "#000000", paddingVertical: 42, paddingHorizontal: 50, lineHeight: 1.35 },
    name: { fontFamily: "Helvetica-Bold", fontSize: 16 },
    line: { marginTop: 2 },
    h2: { fontFamily: "Helvetica-Bold", fontSize: 11, marginTop: 14, marginBottom: 5, paddingBottom: 2, borderBottomWidth: 0.75, borderBottomColor: "#000000" },
    item: { marginBottom: 5 },
    title: { fontFamily: "Helvetica-Bold" },
    footer: { position: "absolute", bottom: 22, left: 50, right: 50, textAlign: "right", fontSize: 8 },
  });
  const contact = [p.city, p.email_public, pi?.phone, bare(url)].filter(Boolean).join(" | ");
  return (
    <Document title={docTitle(p, version)} author={p.full_name} language="id">
      <Page size="A4" style={s.page}>
        <Text style={s.name}>{p.full_name}</Text>
        <Text style={s.line}>{p.headline}</Text>
        <Text style={s.line}>{contact}</Text>
        {pi?.address_domicile ? <Text style={s.line}>{pi.address_domicile}</Text> : null}
        {(p.links ?? []).length > 0 ? <Text style={s.line}>{(p.links ?? []).map((l) => `${l.label}: ${bare(l.url)}`).join(" | ")}</Text> : null}

        <Text style={s.h2}>RINGKASAN</Text>
        <Text>{p.summary}</Text>

        {sectionsOf(entries).map(({ kind, label, list }) => (
          <View key={kind}>
            <Text style={s.h2} minPresenceAhead={30}>
              {label.toUpperCase()}
            </Text>
            {kind === "keahlian" ? (
              <Text>{list.map((e) => e.title).join(", ")}</Text>
            ) : (
              list.map((e) => {
                const meta = [subOf(e), formatRange(e)].filter(Boolean).join(" | ");
                return (
                  <View key={e.id} style={s.item} wrap={false}>
                    <Text style={s.title}>{titleOf(e)}</Text>
                    {meta ? <Text>{meta}</Text> : null}
                  </View>
                );
              })
            )}
          </View>
        ))}
        <Text style={s.footer} fixed render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
      </Page>
    </Document>
  );
}

/* ===================================================================== */
/* 4. INSTANSI — daftar riwayat hidup format resmi                         */
/* ===================================================================== */
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
const BORDER = { borderColor: "#000000", borderWidth: 0.6 } as const;

function Instansi({ profile: p, entries, version, privateInfo: pi, photo, url }: DocProps) {
  const s = StyleSheet.create({
    page: { fontFamily: "Times-Roman", fontSize: 11, color: "#000000", paddingTop: 48, paddingBottom: 56, paddingHorizontal: 56, lineHeight: 1.35 },
    title: { fontFamily: "Times-Bold", fontSize: 14, textAlign: "center", textDecoration: "underline", marginBottom: 18 },
    h2: { fontFamily: "Times-Bold", fontSize: 11.5, marginTop: 14, marginBottom: 6 },
    idRow: { flexDirection: "row", marginBottom: 3 },
    idLabel: { width: 150 },
    idColon: { width: 12 },
    idValue: { flex: 1 },
    photo: { width: 85, height: 113, objectFit: "cover", marginLeft: 16, ...BORDER },
    table: { borderTopWidth: 0.6, borderLeftWidth: 0.6, borderColor: "#000000" },
    tr: { flexDirection: "row" },
    th: { fontFamily: "Times-Bold", backgroundColor: "#EDEDED", textAlign: "center" },
    td: { borderRightWidth: 0.6, borderBottomWidth: 0.6, borderColor: "#000000", paddingVertical: 3, paddingHorizontal: 4 },
    cNo: { width: 28, textAlign: "center" },
    cUraian: { flex: 1 },
    cInst: { width: 150 },
    cTahun: { width: 92, textAlign: "center" },
    closing: { marginTop: 20, textAlign: "justify" },
    sign: { marginTop: 18, marginLeft: "55%" },
    signName: { fontFamily: "Times-Bold", textDecoration: "underline", marginTop: 56 },
    footer: { position: "absolute", bottom: 26, left: 56, right: 56, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: "#444444" },
  });

  const idRows: [string, string | null | undefined][] = [
    ["Nama lengkap", p.full_name],
    ["Jabatan / keterangan", p.headline],
    ["Tempat, tanggal lahir", pi?.birth_place && pi?.birth_date ? `${pi.birth_place}, ${tanggal(pi.birth_date)}` : null],
    ["Alamat", pi?.address_domicile ?? p.city],
    ["Telepon / WhatsApp", pi?.phone],
    ["Email", p.email_public],
    ["Laman", bare(url)],
    ["Media sosial", socialLine(p.links) || null],
  ];
  const sections = sectionsOf(entries);
  const today = tanggal(new Date());
  const kota = (p.city || "").split(",")[0].trim();

  return (
    <Document title={docTitle(p, version)} author={p.full_name} language="id">
      <Page size="A4" style={s.page}>
        <Text style={s.title}>DAFTAR RIWAYAT HIDUP</Text>

        <Text style={s.h2}>I. KETERANGAN PERORANGAN</Text>
        <View style={{ flexDirection: "row" }}>
          <View style={{ flex: 1 }}>
            {idRows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <View key={k} style={s.idRow}>
                  <Text style={s.idLabel}>{k}</Text>
                  <Text style={s.idColon}>:</Text>
                  <Text style={s.idValue}>{v}</Text>
                </View>
              ))}
          </View>
          {photo && (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={photo} style={s.photo} />
          )}
        </View>

        {sections.map(({ kind, label, list }, i) => (
          <View key={kind}>
            <Text style={s.h2} minPresenceAhead={110}>
              {ROMAWI[i + 1] ?? i + 2}. {label.toUpperCase()}
            </Text>
            <View style={s.table}>
              <View style={s.tr}>
                <Text style={[s.td, s.th, s.cNo]}>No</Text>
                <Text style={[s.td, s.th, s.cUraian]}>{kind === "keahlian" ? "Keahlian" : "Uraian"}</Text>
                {kind !== "keahlian" && <Text style={[s.td, s.th, s.cInst]}>{kind === "publikasi" ? "Penerbit" : "Instansi / Penyelenggara"}</Text>}
                {kind !== "keahlian" && <Text style={[s.td, s.th, s.cTahun]}>Tahun</Text>}
              </View>
              {list.map((e, n) => (
                <View key={e.id} style={s.tr} wrap={false}>
                  <Text style={[s.td, s.cNo]}>{n + 1}</Text>
                  <Text style={[s.td, s.cUraian]}>
                    {titleOf(e)}
                    {e.isbn ? `\nISBN ${e.isbn}` : ""}
                    {e.doc_number ? `\n${e.category ?? "No."} ${e.doc_number}` : ""}
                    {e.level ? `\nTingkat ${e.level}` : ""}
                  </Text>
                  {kind !== "keahlian" && <Text style={[s.td, s.cInst]}>{(kind === "publikasi" ? e.publisher : e.institution) ?? "-"}</Text>}
                  {kind !== "keahlian" && <Text style={[s.td, s.cTahun]}>{formatRange(e) || "-"}</Text>}
                </View>
              ))}
            </View>
          </View>
        ))}

        <View wrap={false}>
          <Text style={s.closing}>
            Demikian daftar riwayat hidup ini saya buat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.
          </Text>
          <View style={s.sign}>
            <Text>
              {kota ? `${kota}, ` : ""}
              {today}
            </Text>
            <Text>Yang membuat,</Text>
            <Text style={s.signName}>{p.full_name}</Text>
          </View>
        </View>

        <View style={s.footer} fixed>
          <Text>{p.full_name} — Daftar Riwayat Hidup</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/* ===== Foto ===== */
async function loadPhoto(p: string | null | undefined): Promise<PhotoData> {
  const driveId = driveIdOf(p);
  if (driveId) {
    const file = await driveGet(driveId);
    if (!file || !/jpe?g|png/.test(file.mimeType)) return null;
    return { data: file.bytes, format: file.mimeType.includes("png") ? "png" : "jpg" };
  }
  const u = absoluteUrl(storageUrl(p));
  if (!u) return null;
  try {
    const res = await fetch(u, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!/jpe?g|png/.test(type)) return null;
    return { data: Buffer.from(await res.arrayBuffer()), format: type.includes("png") ? "png" : "jpg" };
  } catch {
    return null; // foto tidak wajib: PDF tetap dibuat
  }
}

const LAYOUTS: Record<CvStyle, (p: DocProps) => ReactElement> = { klasik: Klasik, modern: Modern, ats: Ats, instansi: Instansi };

export async function renderCvPdf(input: CvInput): Promise<Buffer> {
  const style = input.style ?? "klasik";
  const photo = style === "ats" ? null : await loadPhoto(input.profile.photo_jpg_path);
  const pal = PALETTES[input.profile.theme] ?? PALETTES.modern;
  const Layout = LAYOUTS[style];
  return renderToBuffer(<Layout {...input} photo={photo} url={input.site ?? siteUrl()} pal={pal} />);
}

/** Nama berkas unduhan yang aman, mis. "CV Ramli Guru (modern).pdf". */
export function cvFileName(shortName: string, versionName: string | undefined, style: CvStyle, extra = "") {
  const tag = style === "klasik" ? "" : ` (${style})`;
  return `CV ${shortName} ${versionName ?? ""}${extra}${tag}.pdf`.replace(/[^\w .()-]/g, "").replace(/\s+/g, " ");
}
