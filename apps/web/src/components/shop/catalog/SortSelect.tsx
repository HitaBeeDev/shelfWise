"use client";

import type { BookSort } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { useId } from "react";

import { Select } from "@/components/ui/Select";

import { useCatalogNavigation } from "./CatalogNavigation";

const SORTS: { value: BookSort; label: string }[] = [
  { value: "relevance", label: "Most popular" },
  { value: "bestselling", label: "Bestselling" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Best rated" },
  { value: "added", label: "Recently added" },
  { value: "title", label: "Title: A–Z" },
  { value: "author", label: "Author: A–Z" },
];

export function SortSelect() {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const id = useId();

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm whitespace-nowrap text-ink-muted">
        Sort by
      </label>
      <Select
        id={id}
        value={searchParams.get("sort") ?? "relevance"}
        onChange={(e) =>
          setParams({
            sort: e.currentTarget.value === "relevance" ? undefined : e.currentTarget.value,
          })
        }
        className="w-44"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
