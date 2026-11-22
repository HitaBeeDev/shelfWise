import type { CatalogFacets } from "@shelfwise/shared";
import Link from "next/link";

import { catalogFilterChips } from "@/lib/catalog-chips";
import { type CatalogSearchParams, withParams } from "@/lib/catalog-params";
import { cn } from "@/lib/utils";

interface CatalogChipsProps {
  basePath: string;
  searchParams: CatalogSearchParams;
  facets: CatalogFacets;
}

/**
 * The active filters above the results, like search's chips. Each × is a plain link to
 * the same page without that filter (sort kept, back to page 1), so it works before
 * hydration and every state stays a shareable URL.
 */
export function CatalogChips({ basePath, searchParams, facets }: CatalogChipsProps) {
  const chips = catalogFilterChips(searchParams, facets);
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      <ul className="contents">
        {chips.map((chip) => (
          <li key={chip.key}>
            <Link
              href={withParams(basePath, searchParams, { ...chip.remove, page: undefined })}
              scroll={false}
              aria-label={`${chip.label}. Remove this filter`}
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft py-1 pr-1.5 pl-3 text-sm font-medium text-accent",
                "transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              {chip.label}
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-full text-accent/70 group-hover:bg-accent group-hover:text-accent-ink"
              >
                <svg viewBox="0 0 16 16" className="size-3">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {chips.length > 1 && (
        <Link
          href={withParams(
            basePath,
            searchParams,
            Object.fromEntries([
              ["page", undefined],
              ...chips.flatMap((c) => Object.keys(c.remove).map((k) => [k, undefined])),
            ]) as Record<string, undefined>,
          )}
          scroll={false}
          className="px-1 text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Clear all
        </Link>
      )}
    </div>
  );
}
