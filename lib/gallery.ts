import { formatRange } from "./format";
import { KIND_LABEL, type Entry, type EntryKind } from "./types";
import type { GalleryItem } from "@/components/Gallery";

export type Photo = GalleryItem & { kind: EntryKind; year: number | null };

/** Semua foto dari entri (urut entri terbaru lebih dulu, lalu urutan foto di entri). */
export function collectPhotos(entries: Entry[]): Photo[] {
  return entries.flatMap((e) =>
    (e.media ?? [])
      .filter((m) => m.url)
      .map((m) => ({
        id: m.id,
        url: m.url!,
        caption: m.caption,
        width: m.width,
        height: m.height,
        title: e.title,
        href: `/entri/${e.id}`,
        date: formatRange(e) || undefined,
        kind: e.kind,
        year: e.start_date ? Number(e.start_date.slice(0, 4)) : null,
      }))
  );
}

export const kindName = (k: EntryKind) => KIND_LABEL[k];
