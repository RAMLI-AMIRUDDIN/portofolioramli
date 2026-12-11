"use client";
import { useMemo, useState } from "react";
import { Timeline } from "./Blocks";
import { KIND_LABEL, KIND_ORDER, type Entry } from "@/lib/types";

export function FilterableList({ entries, mode, initial = "semua" }: { entries: Entry[]; mode: "kind" | "year"; initial?: string }) {
  const [active, setActive] = useState<string>(initial);
  const [q, setQ] = useState("");

  const options = useMemo(() => {
    if (mode === "kind") {
      return KIND_ORDER.filter((k) => entries.some((e) => e.kind === k)).map((k) => ({
        value: k,
        label: KIND_LABEL[k],
        count: entries.filter((e) => e.kind === k).length,
      }));
    }
    const years = [...new Set(entries.map((e) => e.start_date?.slice(0, 4)).filter(Boolean))] as string[];
    return years.sort().reverse().map((y) => ({ value: y, label: y, count: entries.filter((e) => e.start_date?.startsWith(y)).length }));
  }, [entries, mode]);

  const needle = q.trim().toLowerCase();
  const shown = entries
    .filter((e) => active === "semua" || (mode === "kind" ? e.kind === active : e.start_date?.startsWith(active)))
    .filter(
      (e) =>
        !needle ||
        [e.title, e.institution, e.publisher, e.category, e.level, e.description, e.start_date?.slice(0, 4)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(needle)
    );

  return (
    <>
      <div className="field" style={{ maxWidth: 420, marginBottom: 14 }}>
        <label htmlFor="cari" className="visually-hidden">
          Cari
        </label>
        <input
          id="cari"
          type="search"
          placeholder="Cari judul, lembaga, atau tahun"
          value={q}
          onChange={(ev) => setQ(ev.target.value)}
        />
      </div>
      <div className="filters" role="group" aria-label="Saring">
        <button className="filter" aria-pressed={active === "semua"} onClick={() => setActive("semua")}>
          Semua ({entries.length})
        </button>
        {options.map((o) => (
          <button key={o.value} className="filter" aria-pressed={active === o.value} onClick={() => setActive(o.value)}>
            {o.label} ({o.count})
          </button>
        ))}
      </div>
      {shown.length ? (
        <Timeline entries={shown} />
      ) : (
        <p className="muted" role="status">
          Tidak ada yang cocok dengan “{q}”. Coba kata lain atau pilih “Semua”.
        </p>
      )}
    </>
  );
}
