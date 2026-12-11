"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Susunan bagian beranda: centang untuk menampilkan, tombol naik/turun untuk mengubah urutan.
 * Mengirim input "sections" sesuai urutan, hanya untuk bagian yang dicentang.
 */
export function SectionOrder({ all, active }: { all: [string, string][]; active: string[] }) {
  const label = Object.fromEntries(all);
  const shownAll = !active.length;
  const initial = [...active.filter((k) => k in label), ...all.map(([k]) => k).filter((k) => !active.includes(k))];
  const [order, setOrder] = useState(initial);
  const [on, setOn] = useState<Set<string>>(new Set(shownAll ? all.map(([k]) => k) : active));
  const [say, setSay] = useState("");
  const focusNext = useRef<{ key: string; dir: "up" | "down" } | null>(null);

  // Setelah dipindah, fokus tetap pada tombol bagian yang sama (pindah ke tombol sebelahnya bila sudah di ujung)
  useEffect(() => {
    const f = focusNext.current;
    if (!f) return;
    focusNext.current = null;
    const want = document.getElementById(`sec-${f.key}-${f.dir}`) as HTMLButtonElement | null;
    const other = document.getElementById(`sec-${f.key}-${f.dir === "up" ? "down" : "up"}`) as HTMLButtonElement | null;
    (want && !want.disabled ? want : other)?.focus();
  }, [order]);

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    setSay(`${label[order[i]]} dipindah ke urutan ${j + 1} dari ${order.length}.`);
    focusNext.current = { key: order[i], dir: d < 0 ? "up" : "down" };
  };

  const visible = order.filter((k) => on.has(k));
  return (
    <>
      <ol className="sec-order">
        {order.map((k, i) => (
          <li key={k} className={on.has(k) ? undefined : "is-off"}>
            <label className="check">
              <input
                type="checkbox"
                checked={on.has(k)}
                onChange={(e) => {
                  const s = new Set(on);
                  if (e.target.checked) s.add(k);
                  else s.delete(k);
                  setOn(s);
                }}
              />{" "}
              {label[k]}
            </label>
            <span className="sec-btns">
              <button type="button" id={`sec-${k}-up`} className="btn btn-ghost btn-small" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Naikkan ${label[k]}`}>
                ↑
              </button>
              <button type="button" id={`sec-${k}-down`} className="btn btn-ghost btn-small" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`Turunkan ${label[k]}`}>
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      <p className="visually-hidden" aria-live="polite">
        {say}
      </p>
      {/* "kosong" menandai beranda tanpa bagian tambahan (bukan kembali ke bawaan) */}
      {(visible.length ? visible : ["kosong"]).map((k) => (
        <input key={k} type="hidden" name="sections" value={k} />
      ))}
    </>
  );
}
