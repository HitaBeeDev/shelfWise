"use client";

import { SHELF_STATUSES } from "@shelfwise/shared";
import type { KeyboardEvent } from "react";

import { nextTabIndex } from "@/components/ui/next-tab-index";
import { useT } from "@/i18n/client/use-t";
import type { ShelfFilter } from "@/lib/bookshelf/bookshelf.types";
import { cn } from "@/lib/utils";

import type { JournalView } from "../journal/journal.types";
import { journalTabProps } from "./journal-tab-props";
import { SECONDARY } from "./status-nav.constants";
import { StatusTab } from "./StatusTab";
import { useStatusLine } from "./use-status-line";
import { viewTabId } from "./view-tab-id";

interface StatusNavProps {
  view: JournalView;
  counts: Record<ShelfFilter, number>;
  onSelect: (view: JournalView) => void;
}

/** ARIA tabs pattern: arrows, Home and End move and choose. */
export function StatusNav({ view, counts, onSelect }: StatusNavProps) {
  const t = useT();
  const { rootRef, lineRef } = useStatusLine(view);
  const order: JournalView[] = [...SHELF_STATUSES, ...SECONDARY.map((s) => s.id)];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = nextTabIndex(event.key, order.indexOf(view), order.length);
    if (next === null) return;
    event.preventDefault();
    const target = order[next]!;
    onSelect(target);
    document.getElementById(viewTabId(target))?.focus();
  };

  return (
    <div
      ref={rootRef}
      role="tablist"
      aria-label={t("journal.shelves")}
      onKeyDown={onKeyDown}
      className="relative flex flex-wrap items-end gap-x-8 border-b border-line"
    >
      <span
        ref={lineRef}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 h-0.5 w-px origin-left bg-vermilion opacity-0 duration-[280ms] ease-page data-placed:transition-[translate,scale] motion-reduce:transition-none"
      />
      <div className="flex min-w-0 flex-[3_1_32rem] flex-wrap gap-x-4 sm:grid sm:grid-cols-3 sm:gap-x-8">
        {SHELF_STATUSES.map((status) => (
          <StatusTab
            key={status}
            status={status}
            view={view}
            count={counts[status]}
            onSelect={onSelect}
          />
        ))}
      </div>
      <div className="flex flex-[1_0_auto] items-center gap-x-5 pb-1 sm:justify-end">
        {SECONDARY.map(({ id, label }) => (
          <button
            key={id}
            {...journalTabProps(id, view, onSelect)}
            className={cn(
              "flex h-10 items-center gap-1.5 text-sm transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
              view === id ? "font-semibold text-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {t(label)}
            {id !== "HISTORY" && (
              <span className="text-xs font-normal text-ink-muted tabular-nums">{counts[id]}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
