import Link from "next/link";
import { youtubeId, youtubeStart } from "@/lib/embed";
import { formatRange } from "@/lib/format";
import type { Entry } from "@/lib/types";
import { YouTube } from "./YouTube";

/** Kartu liputan media: video YouTube disematkan ringan, selain itu kartu tautan. */
export function MediaList({ entries }: { entries: Entry[] }) {
  return (
    <ul className="media-grid">
      {entries.map((e) => {
        const yt = youtubeId(e.url);
        const host = (() => {
          try {
            return e.url ? new URL(e.url).hostname.replace(/^www\./, "") : null;
          } catch {
            return null;
          }
        })();
        return (
          <li key={e.id} className="media-card">
            {yt ? (
              <YouTube id={yt} title={e.title} start={youtubeStart(e.url)} />
            ) : (
              <span className="media-mark" aria-hidden="true">
                {e.category ?? "Berita"}
              </span>
            )}
            <div className="media-body">
              <p className="media-meta">{[e.category, e.institution, formatRange(e)].filter(Boolean).join(" · ")}</p>
              <h3>
                <Link href={`/entri/${e.id}`}>{e.title}</Link>
              </h3>
              {e.description && <p className="media-desc">{e.description}</p>}
              {e.url && !yt && (
                <a className="evidence" href={e.url} target="_blank" rel="noopener">
                  Baca di {host ?? "sumber"}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
