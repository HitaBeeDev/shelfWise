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

/**
 * Never relaxed by the API (fallback.ts `NEVER_RELAXED` + author): a result always fits
 * these. Everything else shapes the results but is dropped, visibly, when nothing matches
 * it all (the "Nothing on the shelf matches all of that" page).
 */
const STRICT: ReadonlySet<SearchConstraint> = new Set(["price", "pages", "language", "author"]);
export const isStrictConstraint = (c: SearchConstraint) => STRICT.has(c);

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

  const strict = chips.filter((c) => isStrictConstraint(c.constraint));
  const preferences = chips.filter((c) => !isStrictConstraint(c.constraint));

  return (
    <div className="grid gap-2" aria-label="How we read your search">
      {strict.length > 0 && (
        <ChipRow title="Always applied" q={q} chips={strict} ignored={ignored} />
      )}
      {preferences.length > 0 && (
        <ChipRow
          title="Preferences"
          hint="If nothing matches every preference, we drop them and say so."
          q={q}
          chips={preferences}
          ignored={ignored}
        />
      )}
      {ignored.length > 0 && (
        <ul className="flex flex-wrap items-center gap-2">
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
      )}
    </div>
  );
}

function ChipRow({
  title,
  hint,
  q,
  chips,
  ignored,
}: SearchChipsProps & { title: string; hint?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-ink-muted">{title}:</span>
      <ul className="contents">
        {chips.map((chip) => (
          <li key={chip.constraint}>
            <Link
              href={searchHref(q, [...ignored, chip.constraint])}
              scroll={false}
              aria-label={`${chip.label}. Remove this from the search`}
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-full border py-1 pr-1.5 pl-3 text-sm font-medium",
                isStrictConstraint(chip.constraint)
                  ? "border-discovery/30 bg-discovery-soft text-discovery hover:border-discovery"
                  : "border-line-strong bg-surface text-ink hover:border-ink",
                "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              {chip.label}
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-full opacity-70 group-hover:bg-ink/10 group-hover:opacity-100"
              >
                <svg viewBox="0 0 16 16" className="size-3">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {hint && <span className="text-xs text-ink-muted">{hint}</span>}
    </div>
  );
}
