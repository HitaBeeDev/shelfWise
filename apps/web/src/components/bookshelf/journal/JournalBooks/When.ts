"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

export function When({ entry }: { entry: ShelfEntry }) {
  const t = useT();
  const format = useFormat();
  const day = (d: string) => format.shortDate(`${d}T12:00:00Z`);
  if (entry.status === "READ") {
    return entry.finishedOn
      ? t("entry.finished", { date: day(entry.finishedOn) })
      : t("journal.finishedUndated");
  }
  if (entry.status === "READING" && entry.startedOn) {
    return t("journal.since", { date: day(entry.startedOn) });
  }
  return t("journal.added", { date: format.shortDate(entry.addedAt) });
}
