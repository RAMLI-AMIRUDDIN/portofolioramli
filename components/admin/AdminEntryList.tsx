"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatRange, storageUrl } from "@/lib/format";
import { KIND_LABEL, KIND_ORDER, type Entry, type EntryKind } from "@/lib/types";
import { gapOf, isGapKey, type GapKey } from "@/lib/gaps";

type Row = Entry & { media?: { storage_path: string }[] };
type StatusFilter = "semua" | "terbit" | "draf" | "sorotan";
const PAGE = 20;

export function AdminEntryList({
  entries,
  toggle,
  initialKind,
  initialStatus,
  initialNeed,
}: {
  entries: Row[];
  toggle: (fd: FormData) => void | Promise<void>;
  initialKind?: string;
  initialStatus?: string;
  initialNeed?: string;
}) {
  const [need, setNeed] = useState<GapKey | null>(isGapKey(initialNeed) ? initialNeed : null);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<EntryKind | "semua">(
    KIND_ORDER.includes(initialKind as EntryKind) ? (initialKind as EntryKind) : "semua"
  );
  const [status, setStatus] = useState<StatusFilter>(initialStatus === "draft" ? "draf" : "semua");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (!need || gapOf(need).test(e)) &&
        (kind === "semua" || e.kind === kind) &&
        (status === "semua" ||
          (status === "terbit" && e.status === "published") ||
          (status === "draf" && e.status === "draft") ||
          (status === "sorotan" && e.featured)) &&
        (!needle ||
          [e.title, e.institution, e.publisher, e.start_date?.slice(0, 4)].filter(Boolean).join(" ").toLowerCase().includes(needle))
    );
  }, [entries, q, kind, status, need]);

  const counts = (k: EntryKind) => entries.filter((e) => e.kind === k).length;
  const [limit, setLimit] = useState(PAGE);
  // Kembali ke halaman pertama setiap kali saringan berubah
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setLimit(PAGE);
  };
  const visible = shown.slice(0, limit);

  return (
    <section aria-label="Daftar entri" id="daftar">
      {need && (
        <p className="notice need-chip">
          Menampilkan entri yang {gapOf(need).label}.{" "}
          <button type="button" className="link-btn" onClick={() => reset(setNeed)(null)}>
            Tampilkan semua
          </button>
        </p>
      )}
      <div className="list-tools list-tools-3">
        <input type="search" className="search" placeholder="Cari judul, lembaga, atau tahun" value={q} onChange={(e) => reset(setQ)(e.target.value)} aria-label="Cari entri" />
        <select value={kind} onChange={(e) => reset(setKind)(e.target.value as EntryKind | "semua")} aria-label="Saring jenis">
          <option value="semua">Semua jenis ({entries.length})</option>
          {KIND_ORDER.filter((k) => counts(k) > 0).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]} ({counts(k)})
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => reset(setStatus)(e.target.value as StatusFilter)} aria-label="Saring status">
          <option value="semua">Semua status</option>
          <option value="terbit">Terbit</option>
          <option value="draf">Draf ({entries.filter((e) => e.status === "draft").length})</option>
          <option value="sorotan">Sorotan ({entries.filter((e) => e.featured).length})</option>
        </select>
      </div>

      <p className="muted" role="status" style={{ margin: "4px 0 8px", fontSize: "0.88rem" }}>
        {shown.length} entri{shown.length > visible.length ? `, menampilkan ${visible.length} pertama` : ""}
      </p>

      <ul className="erows">
        {visible.map((e) => {
          const thumb = e.cover_path ?? e.media?.[0]?.storage_path;
          const sub = [e.kind === "publikasi" ? e.publisher : e.institution, formatRange(e)].filter(Boolean).join(" · ");
          return (
            <li key={e.id} className={`erow k-${e.kind}${e.status === "draft" ? " is-draft" : ""}`}>
              <Link href={`/admin/entri/${e.id}`} className="erow-main">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={storageUrl(thumb) ?? ""} alt="" loading="lazy" width={40} height={40} />
                ) : (
                  <span className="entry-card-mark" aria-hidden="true">
                    {KIND_LABEL[e.kind].charAt(0)}
                  </span>
                )}
                <span className="erow-text">
                  <strong>{e.title}</strong>
                  <span className="erow-sub">
                    <span className="entry-card-kind">{KIND_LABEL[e.kind]}</span>
                    {sub && <> · {sub}</>}
                  </span>
                  {(e.status === "draft" || e.evidence_url || e.visibility !== "publik" || !!e.media?.length) && (
                    <span className="entry-card-badges">
                      {e.status === "draft" && <span className="b b-draft">Draf</span>}
                      {e.evidence_url && <span className="b">Berbukti</span>}
                      {e.visibility === "dibagikan" && <span className="b">CV khusus</span>}
                      {e.visibility === "privat" && <span className="b">Pribadi</span>}
                      {!!e.media?.length && <span className="b">{e.media.length} foto</span>}
                    </span>
                  )}
                </span>
              </Link>
              <div className="erow-actions">
                {e.kind !== "keahlian" && e.kind !== "testimoni" && (
                  <form action={toggle}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="field" value="featured" />
                    <input type="hidden" name="value" value={String(!e.featured)} />
                    <button
                      className={`icon-btn erow-star${e.featured ? " is-on" : ""}`}
                      aria-pressed={e.featured}
                      aria-label={e.featured ? `Lepas dari sorotan: ${e.title}` : `Jadikan sorotan: ${e.title}`}
                      title={e.featured ? "Lepas dari sorotan" : "Jadikan sorotan"}
                    >
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                        <path
                          d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
                          fill={e.featured ? "currentColor" : "none"}
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </form>
                )}
                <form action={toggle}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="field" value="status" />
                  <input type="hidden" name="value" value={e.status === "draft" ? "published" : "draft"} />
                  <button className="btn btn-ghost btn-small erow-pub">{e.status === "draft" ? "Terbitkan" : "Jadikan draf"}</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="muted">Tidak ada entri yang cocok.</p>}
      {shown.length > visible.length && (
        <p style={{ textAlign: "center", marginTop: 14 }}>
          <button type="button" className="btn btn-ghost" onClick={() => setLimit((n) => n + PAGE)}>
            Tampilkan {Math.min(PAGE, shown.length - visible.length)} lagi ({shown.length - visible.length} tersisa)
          </button>
        </p>
      )}
    </section>
  );
}
