"use client";

import type { ShelfStatus } from "@shelfwise/shared";

import { RollingValue } from "@/components/account/edition/motion/RollingValue";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { JournalView } from "../journal/journal.types";
import { journalTabProps } from "./journal-tab-props";

interface StatusTabProps {
  status: ShelfStatus;
  view: JournalView;
  count: number;
  onSelect: (view: JournalView) => void;
}

export function StatusTab({ status, view, count, onSelect }: StatusTabProps) {
  const t = useT();
  return (
    <button
      {...journalTabProps(status, view, onSelect)}
      className="group/tab grid min-w-0 gap-0.5 pt-3 pb-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
    >
      <span className="flex items-baseline gap-1.5 sm:justify-between sm:gap-3">
        <span
          className={cn(
            "min-w-0 truncate text-[0.9375rem] transition-colors duration-(--motion-fast) sm:text-base",
            view === status ? "font-semibold text-ink" : "text-ink-muted group-hover/tab:text-ink",
          )}
        >
          {t(`shelfStatus.${status}`)}
        </span>
        <RollingValue
          value={String(count)}
          className="shrink-0 text-sm text-ink-muted tabular-nums"
        />
      </span>
      <span className="hidden truncate font-editorial text-[0.9375rem] leading-tight text-ink-muted italic sm:block">
        {t(`journal.ident.${status}`)}
      </span>
    </button>
  );
}
