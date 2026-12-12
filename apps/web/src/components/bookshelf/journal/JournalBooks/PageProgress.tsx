"use client";

import type { ShelfEntry } from "@shelfwise/shared";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";
import { progressPercent } from "@/lib/bookshelf/progress-percent";

import { useBookshelf } from "../../use-bookshelf/use-bookshelf";

/**
 */
export function PageProgress({ entry }: { entry: ShelfEntry }) {
  const t = useT();
  const shelf = useBookshelf();
  const id = useId();
  const percent = progressPercent(entry);

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor={id} className="opacity-80">
          {t("entry.page")}
        </label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={entry.pages ?? undefined}
          defaultValue={entry.currentPage ?? ""}
          key={entry.currentPage ?? "none"}
          onBlur={(e) => {
            const value = e.target.value === "" ? null : Number(e.target.value);
            if (value !== entry.currentPage) {
              shelf.update.mutate({ id: entry.id, body: { currentPage: value } });
            }
          }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="h-8 w-20 border border-[#171714]/35 bg-transparent px-2 text-sm tabular-nums hover:border-[#171714] focus-visible:border-[#171714] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#171714] pointer-coarse:text-base"
        />
        {entry.pages && <span className="opacity-80">{t("entry.of", { pages: entry.pages })}</span>}
        {percent !== null && (
          <span className="ml-auto text-xs tabular-nums opacity-80">{percent}%</span>
        )}
      </div>
      {percent !== null && (
        <span
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t("entry.percentRead", { title: entry.title, percent })}
          className="block h-1 bg-[#171714]/12"
        >
          <span
            className="block h-full bg-[#171714] transition-[width] duration-[450ms] ease-page motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </span>
      )}
    </div>
  );
}
