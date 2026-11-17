import type { SearchChip, SearchConstraint } from "@shelfwise/shared";
import Link from "next/link";

import { cn } from "@/lib/utils";

const CONSTRAINT_LABEL: Record<SearchConstraint, string> = {
  price: "price",
  pages: "length",
  language: "language",
  author: "author",
  genre: "genre",
  format: "format",
  year: "year",
  like: "“like…”",
  short: "short reads first",
  gift: "gift",
};

interface SearchChipsProps {
  q: string;
  chips: SearchChip[];
  ignored: SearchConstraint[];
}

function searchHref(q: string, ignored: SearchConstraint[]) {
  const params = new URLSearchParams({ q });
  if (ignored.length > 0) params.set("ignore", ignored.join(","));
  return `/search?${params.toString()}`;
}

/**
 * ★ What the search understood, as chips. Each × is a plain link that re-runs the same
 * search with that constraint ignored (no JavaScript needed); ignored ones can be put back.
 */
export function SearchChips({ q, chips, ignored }: SearchChipsProps) {
  if (chips.length === 0 && ignored.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="How we read your search">
      <span className="text-sm text-ink-muted">Understood as:</span>
      <ul className="contents">
        {chips.map((chip) => (
          <li key={chip.constraint}>
            <Link
              href={searchHref(q, [...ignored, chip.constraint])}
              scroll={false}
              aria-label={`${chip.label}. Remove this from the search`}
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
        {ignored.map((constraint) => (
          <li key={`ignored-${constraint}`}>
            <Link
              href={searchHref(
                q,
                ignored.filter((c) => c !== constraint),
              )}
              scroll={false}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-ink-muted",
                "hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <span aria-hidden>+</span> Use {CONSTRAINT_LABEL[constraint]} again
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
