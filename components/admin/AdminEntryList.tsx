"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatRange, storageUrl } from "@/lib/format";
import { KIND_LABEL, KIND_ORDER, type Entry, type EntryKind } from "@/lib/types";
import { gapOf, isGapKey, type GapKey } from "@/lib/gaps";

type Row = Entry & { media?: { storage_path: string }[] };
type StatusFilter = "semua" | "terbit" | "draf" | "sorotan";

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

  return (
    <section aria-label="Daftar entri" id="daftar">
      {need && (
        <p className="notice need-chip">
          Menampilkan entri yang {gapOf(need).label}.{" "}
          <button type="button" className="link-btn" onClick={() => setNeed(null)}>
            Tampilkan semua
          </button>
        </p>
      )}
      <div className="list-tools">
        <input type="search" className="search" placeholder="Cari judul, lembaga, atau tahun" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari entri" />
        <select value={kind} onChange={(e) => setKind(e.target.value as EntryKind | "semua")} aria-label="Saring jenis">
          <option value="semua">Semua jenis ({entries.length})</option>
          {KIND_ORDER.filter((k) => counts(k) > 0).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]} ({counts(k)})
            </option>
          ))}
        </select>
      </div>
      <div className="filters" role="group" aria-label="Saring status">
        {(
          [
            ["semua", "Semua"],
            ["terbit", "Terbit"],
            ["draf", `Draf (${entries.filter((e) => e.status === "draft").length})`],
            ["sorotan", `Sorotan (${entries.filter((e) => e.featured).length})`],
          ] as [StatusFilter, string][]
        ).map(([v, l]) => (
          <button key={v} type="button" className="filter" aria-pressed={status === v} onClick={() => setStatus(v)}>
            {l}
          </button>
        ))}
      </div>

      <p className="muted" role="status" style={{ margin: "4px 0 12px", fontSize: "0.9rem" }}>
        {shown.length} entri ditampilkan
      </p>

      <ul className="entry-cards">
        {shown.map((e) => {
          const thumb = e.cover_path ?? e.media?.[0]?.storage_path;
          return (
            <li key={e.id} className={`entry-card k-${e.kind}${e.status === "draft" ? " is-draft" : ""}`}>
              <Link href={`/admin/entri/${e.id}`} className="entry-card-main">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={storageUrl(thumb) ?? ""} alt="" loading="lazy" />
                ) : (
                  <span className="entry-card-mark" aria-hidden="true">
                    {KIND_LABEL[e.kind].charAt(0)}
                  </span>
                )}
                <span className="entry-card-text">
                  <span className="entry-card-kind">{KIND_LABEL[e.kind]}</span>
                  <strong>{e.title}</strong>
                  <span className="entry-card-sub">{[e.kind === "publikasi" ? e.publisher : e.institution, formatRange(e)].filter(Boolean).join(" · ")}</span>
                  <span className="entry-card-badges">
                    {e.status === "draft" && <span className="b b-draft">Draf</span>}
                    {e.featured && <span className="b b-star">Sorotan</span>}
                    {e.evidence_url && <span className="b">Berbukti</span>}
                    {e.visibility === "dibagikan" && <span className="b">CV khusus</span>}
                    {e.visibility === "privat" && <span className="b">Pribadi</span>}
                    {!!e.media?.length && <span className="b">{e.media.length} foto</span>}
                  </span>
                </span>
              </Link>
              <div className="entry-card-actions">
                <form action={toggle}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="field" value="status" />
                  <input type="hidden" name="value" value={e.status === "draft" ? "published" : "draft"} />
                  <button className="btn btn-ghost btn-small">{e.status === "draft" ? "Terbitkan" : "Jadikan draf"}</button>
                </form>
                {e.kind !== "keahlian" && e.kind !== "testimoni" && (
                  <form action={toggle}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="field" value="featured" />
                    <input type="hidden" name="value" value={String(!e.featured)} />
                    <button className="btn btn-ghost btn-small" aria-pressed={e.featured}>
                      {e.featured ? "Lepas sorotan" : "Jadikan sorotan"}
                    </button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="muted">Tidak ada entri yang cocok.</p>}
    </section>
  );
}
