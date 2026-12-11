import "server-only";
import path from "node:path";
import { Document, Font, Image, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { absoluteUrl, formatRange, siteUrl, storageUrl } from "@/lib/format";
import { driveGet, driveIdOf } from "@/lib/drive";
import { KIND_LABEL, KIND_ORDER, type CvVersion, type Entry, type Profile, type ProfilePrivate } from "@/lib/types";

const dir = path.join(process.cwd(), "lib/pdf/fonts");
Font.register({
  family: "Public Sans",
  fonts: [
    { src: path.join(dir, "public-sans-latin-400-normal.woff") },
    { src: path.join(dir, "public-sans-latin-600-normal.woff"), fontWeight: 600 },
    { src: path.join(dir, "public-sans-latin-400-italic.woff"), fontStyle: "italic" },
  ],
});
Font.register({ family: "Bricolage", src: path.join(dir, "bricolage-grotesque-latin-700-normal.woff"), fontWeight: 700 });
Font.registerHyphenationCallback((w) => [w]);

const BLUE = "#174EA6";
const YELLOW = "#FBBC04";
const MUTED = "#5F6368";

const s = StyleSheet.create({
  page: { fontFamily: "Public Sans", fontSize: 9.5, color: "#202124", paddingTop: 40, paddingBottom: 48, paddingHorizontal: 46, lineHeight: 1.4 },
  head: { borderBottomWidth: 3, borderBottomColor: YELLOW, paddingBottom: 12, marginBottom: 6, flexDirection: "row", alignItems: "flex-end" },
  headText: { flex: 1 },
  photo: { width: 66, height: 82, objectFit: "cover", borderRadius: 4, marginLeft: 16 },
  name: { fontFamily: "Bricolage", fontWeight: 700, fontSize: 22, color: BLUE, lineHeight: 1.2, marginBottom: 2 },
  headline: { fontSize: 11, fontWeight: 600, marginTop: 4 },
  contact: { color: MUTED, marginTop: 4 },
  summary: { marginTop: 10 },
  h2: { fontFamily: "Bricolage", fontWeight: 700, fontSize: 12, color: BLUE, marginTop: 16, marginBottom: 6 },
  row: { flexDirection: "row", marginBottom: 5 },
  when: { width: 112, color: MUTED, paddingRight: 8 },
  what: { flex: 1 },
  title: { fontWeight: 600 },
  sub: { color: MUTED },
  skills: { flexDirection: "row", flexWrap: "wrap" },
  skill: { marginRight: 12, marginBottom: 3 },
  footer: { position: "absolute", bottom: 22, left: 46, right: 46, flexDirection: "row", justifyContent: "space-between", color: MUTED, fontSize: 8 },
  privat: { marginTop: 8, padding: 8, backgroundColor: "#FEF7E0", borderRadius: 4 },
});

export interface CvInput {
  profile: Profile;
  entries: Entry[];
  version?: CvVersion;
  privateInfo?: ProfilePrivate | null;
  /** Alamat situs yang dicetak di kaki halaman; bawaan NEXT_PUBLIC_SITE_URL */
  site?: string;
}

type PhotoData = { data: Buffer; format: "jpg" | "png" } | null;

function CvDoc({ profile: p, entries, version, privateInfo: pi, photo, site }: CvInput & { photo: PhotoData }) {
  const url = site ?? siteUrl();
  const contact = [p.city, p.email_public, url.replace(/^https?:\/\//, "")].filter(Boolean).join("   |   ");
  return (
    <Document title={`CV ${p.full_name}${version ? ` (${version.name})` : ""}`} author={p.full_name} language="id">
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          <View style={s.headText}>
            <Text style={s.name}>{p.full_name}</Text>
            <Text style={s.headline}>{p.headline}</Text>
            <Text style={s.contact}>{contact}</Text>
          </View>
          {photo && (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={photo} style={s.photo} />
          )}
        </View>
        {pi && (
          <View style={s.privat}>
            {[
              pi.birth_place && pi.birth_date && `Tempat, tanggal lahir: ${pi.birth_place}, ${new Date(pi.birth_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`,
              pi.phone && `Telepon/WhatsApp: ${pi.phone}`,
              pi.email_other && `Email lain: ${pi.email_other}`,
              pi.address_domicile && `Alamat: ${pi.address_domicile}`,
            ]
              .filter(Boolean)
              .map((t) => (
                <Text key={t as string}>{t}</Text>
              ))}
          </View>
        )}
        <Text style={s.summary}>{p.summary}</Text>

        {KIND_ORDER.filter((k) => k !== "testimoni").map((k) => {
          const list = entries.filter((e) => e.kind === k);
          if (!list.length) return null;
          return (
            <View key={k}>
              <Text style={s.h2} minPresenceAhead={40}>
                {KIND_LABEL[k]}
              </Text>
              {k === "keahlian" ? (
                <View style={s.skills}>
                  {list.map((e) => (
                    <Text key={e.id} style={s.skill}>
                      • {e.title}
                    </Text>
                  ))}
                </View>
              ) : (
                list.map((e) => (
                  <View key={e.id} style={s.row} wrap={false}>
                    <Text style={s.when}>{formatRange(e)}</Text>
                    <View style={s.what}>
                      <Text style={s.title}>
                        {e.title}
                        {e.pub_status === "proses" ? " (dalam proses)" : ""}
                      </Text>
                      {(() => {
                        const sub = [k === "publikasi" ? e.publisher : e.institution, e.isbn && `ISBN ${e.isbn}`, e.level && `Tingkat ${e.level}`]
                          .filter(Boolean)
                          .join(", ");
                        return sub ? <Text style={s.sub}>{sub}</Text> : null;
                      })()}
                    </View>
                  </View>
                ))
              )}
            </View>
          );
        })}

        <View style={s.footer} fixed>
          <Link src={url} style={{ color: MUTED, textDecoration: "none" }}>
            Versi terbaru: {url.replace(/^https?:\/\//, "")}
          </Link>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

async function loadPhoto(path: string | null | undefined): Promise<PhotoData> {
  const driveId = driveIdOf(path);
  if (driveId) {
    const f = await driveGet(driveId);
    if (!f || !/jpe?g|png/.test(f.mimeType)) return null;
    return { data: f.bytes, format: f.mimeType.includes("png") ? "png" : "jpg" };
  }
  const url = absoluteUrl(storageUrl(path));
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!/jpe?g|png/.test(type)) return null;
    return { data: Buffer.from(await res.arrayBuffer()), format: type.includes("png") ? "png" : "jpg" };
  } catch {
    return null; // foto tidak wajib: PDF tetap dibuat
  }
}

export async function renderCvPdf(input: CvInput): Promise<Buffer> {
  const photo = await loadPhoto(input.profile.photo_jpg_path);
  return renderToBuffer(<CvDoc {...input} photo={photo} />);
}
