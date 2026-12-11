"use client";
import { useMemo, useState } from "react";
import { Timeline } from "./Blocks";
import { KIND_LABEL, KIND_ORDER, type Entry } from "@/lib/types";

export function FilterableList({ entries, mode }: { entries: Entry[]; mode: "kind" | "year" }) {
  const [active, setActive] = useState<string>("semua");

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

  const shown = active === "semua" ? entries : entries.filter((e) => (mode === "kind" ? e.kind === active : e.start_date?.startsWith(active)));

  return (
    <>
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
      <Timeline entries={shown} />
    </>
  );
}
