import { Landmark, Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  /** Builds the URL for a page, keeping the current filters (filters live in the URL). */
  hrefForPage: (page: number) => string;
  className?: string;
}

/** 1 … 4 [5] 6 … 20: first, last, and the current page's neighbours. */
export function pageWindow(page: number, totalPages: number): (number | "gap")[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  for (const p of sorted) {
    const prev = result.at(-1);
    if (typeof prev === "number" && p - prev === 2) result.push(prev + 1);
    else if (typeof prev === "number" && p - prev > 2) result.push("gap");
    result.push(p);
  }
  return result;
}

const itemClasses = cn(
  "grid h-9 min-w-9 place-items-center rounded-sm px-2 text-sm tabular-nums",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
);

/** Real links (not buttons), so every page is crawlable and opens in a new tab. */
export function Pagination({ page, totalPages, hrefForPage, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const arrow = (target: number, label: MessageKey, path: string) =>
    target < 1 || target > totalPages ? (
      <span aria-hidden className={cn(itemClasses, "text-ink-muted/50")}>
        <svg viewBox="0 0 16 16" className="size-4">
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </span>
    ) : (
      <Link
        href={hrefForPage(target)}
        className={cn(itemClasses, "text-ink hover:bg-surface-sunken")}
      >
        <span className="sr-only">
          <T k={label} />
        </span>
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </Link>
    );

  return (
    <Landmark labelKey="ui.pagination" className={className}>
      <ul className="flex items-center gap-1">
        <li>{arrow(page - 1, "ui.prevPage", "M10 4L6 8l4 4")}</li>
        {pageWindow(page, totalPages).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className={cn(itemClasses, "text-ink-muted")}>
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefForPage(item)}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  itemClasses,
                  "text-ink hover:bg-surface-sunken",
                  "aria-[current=page]:bg-ink aria-[current=page]:text-paper",
                )}
              >
                <span className="sr-only">
                  <T k="ui.page" vars={{ n: item }} />
                </span>
                <span aria-hidden>{item}</span>
              </Link>
            </li>
          ),
        )}
        <li>{arrow(page + 1, "ui.nextPage", "M6 4l4 4-4 4")}</li>
      </ul>
    </Landmark>
  );
}
