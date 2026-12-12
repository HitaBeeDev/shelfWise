"use client";

import type { WishlistList } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { type View } from "../collection/collection.types";
import { type Sort, SORTS } from "../collection/sort-items";
import { AddAll } from "./AddAll";
import { ViewIcon } from "./ViewIcon";

export function CollectionTools({
  list,
  sort,
  view,
  onSort,
  onView,
}: {
  list: WishlistList;
  sort: Sort;
  view: View;
  onSort: (sort: Sort) => void;
  onView: (view: View) => void;
}) {
  const t = useT();

  return (
    // Its own flex group from `sm`; on phones its pieces join the row they sit in.
    <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
      <AddAll list={list} />
      <label className="relative flex h-10 items-center text-sm">
        <span className="sr-only">{t("wishPage.sort")}</span>
        <select
          value={sort}
          onChange={(e) => onSort(e.currentTarget.value as Sort)}
          className="h-10 appearance-none bg-transparent pr-6 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:text-base"
        >
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`wishPage.sort.${s}`)}
            </option>
          ))}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="pointer-events-none absolute right-0 size-4"
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </label>
      <div role="group" aria-label={t("wishPage.view")} className="flex">
        {(["grid", "list"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            aria-label={t(`wishPage.view.${v}`)}
            title={t(`wishPage.view.${v}`)}
            onClick={() => onView(v)}
            className="grid size-10 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink aria-pressed:text-ink"
          >
            <ViewIcon view={v} />
          </button>
        ))}
      </div>
    </div>
  );
}
