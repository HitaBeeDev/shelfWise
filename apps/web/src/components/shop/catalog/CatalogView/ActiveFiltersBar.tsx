import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";

/** What's filtered, wherever the reader is on the page, and one way out. */
export function ActiveFiltersBar({ count, clearHref }: { count: number; clearHref: string }) {
  if (count === 0) return null;
  return (
    <div className="flex items-baseline justify-between gap-3 border-y border-ink/20 py-2 text-xs">
      <span className="font-semibold">
        <T
          k={count === 1 ? "catalog.filtersActive.one" : "catalog.filtersActive.other"}
          vars={{ count }}
        />
      </span>
      <Link
        href={clearHref}
        scroll={false}
        className="text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <T k="catalog.clearAll" />
      </Link>
    </div>
  );
}
