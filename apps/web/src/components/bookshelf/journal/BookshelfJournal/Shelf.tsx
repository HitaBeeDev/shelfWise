"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import type { JournalView } from "../journal/journal.types";
import { JournalBooks } from "../JournalBooks/JournalBooks";

export function Shelf({
  view,
  entries,
  filtered,
  onTag,
}: {
  view: Exclude<JournalView, "HISTORY">;
  entries: ShelfEntry[];
  filtered: boolean;
  onTag: (tag: string) => void;
}) {
  const t = useT();
  if (entries.length === 0) {
    const status = view === "WANT_TO_READ" || view === "READING" || view === "READ" ? view : null;
    return (
      <p className="max-w-xl border-l-2 border-vermilion py-1 pl-4 font-editorial text-lg leading-snug text-ink-muted italic">
        {status && !filtered ? t(`journal.shelfEmpty.${status}`) : t("shelfView.nothing")}
      </p>
    );
  }
  return <JournalBooks entries={entries} view={view} onTag={onTag} />;
}
