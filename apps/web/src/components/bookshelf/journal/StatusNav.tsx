"use client";

import { SHELF_STATUSES } from "@shelfwise/shared";
import { type KeyboardEvent, useCallback, useLayoutEffect, useRef } from "react";

import { RollingValue } from "@/components/account/edition/EditionMotion";
import { useT } from "@/i18n/client";
import type { ShelfFilter } from "@/lib/bookshelf";
import { cn } from "@/lib/utils";

import type { JournalView } from "./journal";

export const viewTabId = (view: JournalView) => `journal-tab-${view}`;
export const JOURNAL_PANEL = "journal-panel";

const SECONDARY: { id: JournalView; label: "shelf.noStatus" | "shelf.all" | "shelf.history" }[] = [
  { id: "NONE", label: "shelf.noStatus" },
  { id: "ALL", label: "shelf.all" },
  { id: "HISTORY", label: "shelf.history" },
];

/**
 * ★ The shelves: Want to read, Reading and Read as the three main tabs, each with its
 * real count and its line in the italic serif (Someday. / Right now. / Remembered.), the
 * official label always first; then No status, All and History, smaller. One thin
 * vermilion line travels to the chosen shelf (shared layout, 280ms); counts roll when a
 * book changes shelf. Tabs pattern: arrows, Home and End move and choose.
 */
export function StatusNav({
  view,
  counts,
  onSelect,
}: {
  view: JournalView;
  counts: Record<ShelfFilter, number>;
  onSelect: (view: JournalView) => void;
}) {
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const order: JournalView[] = [...SHELF_STATUSES, ...SECONDARY.map((s) => s.id)];

  const measure = useCallback(() => {
    const line = lineRef.current;
    const tab = document.getElementById(viewTabId(view));
    if (!line || !tab) return;
    line.style.translate = `${tab.offsetLeft}px ${tab.offsetTop + tab.offsetHeight - 2}px`;
    line.style.scale = `${tab.offsetWidth} 1`;
    line.style.opacity = "1";
    if (!("placed" in line.dataset)) requestAnimationFrame(() => (line.dataset.placed = ""));
  }, [view]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const i = order.indexOf(view);
    const next =
      event.key === "ArrowRight"
        ? (i + 1) % order.length
        : event.key === "ArrowLeft"
          ? (i - 1 + order.length) % order.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? order.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const target = order[next]!;
    onSelect(target);
    document.getElementById(viewTabId(target))?.focus();
  };

  const tab = (id: JournalView) => ({
    id: viewTabId(id),
    role: "tab" as const,
    type: "button" as const,
    "aria-selected": view === id,
    "aria-controls": JOURNAL_PANEL,
    tabIndex: view === id ? 0 : -1,
    onClick: () => onSelect(id),
  });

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
      <div className="grid min-w-0 flex-[3_1_32rem] grid-cols-3 gap-x-5 sm:gap-x-8">
        {SHELF_STATUSES.map((status) => (
          <button
            key={status}
            {...tab(status)}
            className={cn(
              "group/tab grid min-w-0 gap-0.5 pt-3 pb-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
            )}
          >
            <span className="flex items-baseline gap-1.5 sm:justify-between sm:gap-3">
              <span
                className={cn(
                  "truncate text-[0.9375rem] transition-colors duration-(--motion-fast) sm:text-base",
                  view === status
                    ? "font-semibold text-ink"
                    : "text-ink-muted group-hover/tab:text-ink",
                )}
              >
                {t(`shelfStatus.${status}`)}
              </span>
              <RollingValue
                value={String(counts[status])}
                className="text-sm text-ink-muted tabular-nums"
              />
            </span>
            <span className="hidden truncate font-editorial text-[0.9375rem] leading-tight text-ink-muted italic sm:block">
              {t(`journal.ident.${status}`)}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-[1_0_auto] items-center gap-x-5 pb-1 sm:justify-end">
        {SECONDARY.map(({ id, label }) => (
          <button
            key={id}
            {...tab(id)}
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
