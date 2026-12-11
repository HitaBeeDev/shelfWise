import type { CatalogFacets } from "@shelfwise/shared";

import { Landmark } from "@/i18n/client/Landmark";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import type { Locale } from "@/i18n/config/config.types";
import { catalogFilterChips } from "@/lib/catalog-chips/catalog-filter-chips";
import { type CatalogSearchParams } from "@/lib/catalog-params/catalog-params.types";
import { withParams } from "@/lib/catalog-params/with-params";
import { cn } from "@/lib/utils";

interface CatalogChipsProps {
  lang: Locale;
  basePath: string;
  searchParams: CatalogSearchParams;
  facets: CatalogFacets;
}

/**
 * Each × is a plain link, so it works before hydration and every state stays a shareable
 * URL.
 */
export function CatalogChips({ lang, basePath, searchParams, facets }: CatalogChipsProps) {
  const chips = catalogFilterChips(searchParams, facets, lang);
  if (chips.length === 0) return null;

  return (
    <Landmark
      as="section"
      labelKey="catalog.activeFilters"
      className="flex flex-wrap items-center gap-2"
    >
      <ul className="contents">
        {chips.map((chip) => (
          <li key={chip.key}>
            <Link
              href={withParams(basePath, searchParams, { ...chip.remove, page: undefined })}
              scroll={false}
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-none border border-ink bg-paper py-0.5 pr-1 pl-2.5 text-xs font-bold tracking-[0.02em] text-ink uppercase",
                "transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <span className="sr-only">
                <T k="catalog.removeFilter" vars={{ label: chip.label }} />
              </span>
              <span aria-hidden>{chip.label}</span>
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-none text-ink/70 transition-colors duration-(--motion-fast) group-hover:bg-ink group-hover:text-paper"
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
          <T k="catalog.clearAll" />
        </Link>
      )}
    </Landmark>
  );
}
