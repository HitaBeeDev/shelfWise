// A table of contents from Open Library's edition record (CHECKLIST 25.1). Pure.
//
// Library catalogue habits are cleaned up ("Thoughtcrime --", parts joined with " ; ",
// nesting that starts at 1); anything that isn't a table of contents (a numbered
// subject list typed into the field) is dropped whole. No contents beats wrong ones.

import type { TocEntry } from "@shelfwise/shared";

interface RawEntry {
  level?: unknown;
  label?: unknown;
  title?: unknown;
  pagenum?: unknown;
}

const MAX_ENTRIES = 150;
const text = (value: unknown) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
/** "Thoughtcrime --" → "Thoughtcrime"; also a trailing " /" or " :" left by cataloguers. */
const tidy = (value: string) => value.replace(/\s*(?:--|[/:;])\s*$/, "").trim();

/** "1.youth dental care.2.girls dental care.3.…": a subject list, not a chapter. */
const looksLikeSubjectList = (title: string) => (title.match(/\b\d+\.\S/g) ?? []).length >= 3;

export function tableOfContentsOf(raw: unknown): TocEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: TocEntry[] = [];
  const levels = raw
    .map((e: RawEntry) => (typeof e?.level === "number" ? e.level : 0))
    .filter((l) => Number.isInteger(l) && l >= 0);
  const base = levels.length ? Math.min(...levels) : 0;

  for (const entry of raw as RawEntry[]) {
    const rawTitle = tidy(text(entry?.title));
    const rawLabel = tidy(text(entry?.label)) || null;
    if (!rawTitle && !rawLabel) continue;
    // Only a label ("Kapitel 1", "I"): that is the line's title.
    const title = rawTitle || rawLabel!;
    const label = rawTitle ? rawLabel : null;
    if (looksLikeSubjectList(title) || title.length > 300) return [];
    const level = Math.min(
      2,
      Math.max(0, (typeof entry?.level === "number" ? entry.level : 0) - base),
    );
    const page = text(entry?.pagenum).slice(0, 12) || null;
    // "Salem's lot. Prologue ; Part 1: The Marsten House ; …" → one line per part.
    const parts = page
      ? [title]
      : title
          .split(/\s+;\s+/)
          .map(tidy)
          .filter(Boolean);
    parts.forEach((part, i) =>
      entries.push({
        level,
        label: i === 0 ? (label?.slice(0, 40) ?? null) : null,
        title: part,
        page: i === parts.length - 1 ? page : null,
      }),
    );
  }
  // One line isn't a table of contents.
  return entries.length >= 2 ? entries.slice(0, MAX_ENTRIES) : [];
}
