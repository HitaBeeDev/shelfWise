"use client";

import type { BookSort } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { useId } from "react";

import { useT } from "@/i18n/client";

import { useCatalogNavigation } from "./CatalogNavigation";

/**
 * ★ Two groups, so the scope of each sort is plain (docs/DECISIONS.md D11): Open Library
 * sorts its whole result set; the rest are about the shop's own data (sales, demo prices,
 * its own ratings) and sort the books already in Shelfwise.
 */
const SORT_GROUPS: { label: "sort.group.live" | "sort.group.shop"; sorts: BookSort[] }[] = [
  { label: "sort.group.live", sorts: ["relevance", "newest", "title"] },
  {
    label: "sort.group.shop",
    sorts: ["bestselling", "price_asc", "price_desc", "rating", "added", "author"],
  },
];

/**
 * `curated`: the page is Discover's mix (several shelves, dealt in turn), so the default
 * order is "Our selection", not "Most read": nothing on it is ranked by one measure.
 */
export function SortSelect({ curated = false }: { curated?: boolean }) {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const id = useId();
  const t = useT();

  return (
    <div className="flex items-center gap-2">
      {/* The label is read out everywhere but shown from sm: at 375 px the count, the
          filter button and the select share one line. */}
      <label
        htmlFor={id}
        className="sr-only text-xs font-semibold whitespace-nowrap text-ink-muted uppercase sm:not-sr-only"
      >
        {t("sort.label")}
      </label>
      {/* Native, so keyboard, mobile pickers and screen readers work as they should; drawn
          as the shop's rectangular control: a 2px ink frame, bold small caps, the chevron. */}
      <span className="relative">
        <select
          id={id}
          value={searchParams.get("sort") ?? "relevance"}
          onChange={(e) =>
            setParams({
              sort: e.currentTarget.value === "relevance" ? undefined : e.currentTarget.value,
            })
          }
          className="h-9 w-44 appearance-none rounded-none border-2 border-ink bg-transparent pr-8 pl-3 text-xs font-bold tracking-[0.02em] text-ink uppercase transition-colors duration-(--motion-fast) hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:h-11"
        >
          {SORT_GROUPS.map((group) => (
            <optgroup key={group.label} label={t(group.label)}>
              {group.sorts.map((sort) => (
                <option key={sort} value={sort}>
                  {t(sort === "relevance" && curated ? "sort.curated" : `sort.${sort}`)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2"
        >
          <path
            d="M3 4.5l3 3 3-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      </span>
    </div>
  );
}
