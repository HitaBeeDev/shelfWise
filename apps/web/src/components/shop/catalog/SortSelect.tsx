"use client";

import type { BookSort } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { useId } from "react";

import { Select } from "@/components/ui/Select";
import { useT } from "@/i18n/client";

import { useCatalogNavigation } from "./CatalogNavigation";

const SORTS: BookSort[] = [
  "relevance",
  "bestselling",
  "price_asc",
  "price_desc",
  "newest",
  "rating",
  "added",
  "title",
  "author",
];

export function SortSelect() {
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
        className="sr-only text-sm whitespace-nowrap text-ink-muted sm:not-sr-only"
      >
        {t("sort.label")}
      </label>
      <Select
        id={id}
        value={searchParams.get("sort") ?? "relevance"}
        onChange={(e) =>
          setParams({
            sort: e.currentTarget.value === "relevance" ? undefined : e.currentTarget.value,
          })
        }
        className="w-40 sm:w-44 pointer-coarse:h-11"
      >
        {SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {t(`sort.${sort}`)}
          </option>
        ))}
      </Select>
    </div>
  );
}
