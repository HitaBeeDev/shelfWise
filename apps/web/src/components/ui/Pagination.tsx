import { Landmark } from "@/i18n/client/Landmark";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

import { pageWindow } from "./page-window";
import { PageArrow } from "./PageArrow";
import { PAGINATION_ITEM_CLASSES } from "./pagination-item-classes";

interface PaginationProps {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  className?: string;
}

/** Real links, so every page is crawlable and opens in a new tab. */
export function Pagination({ page, totalPages, hrefForPage, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const hasPrevious = page - 1 >= 1;
  const hasNext = page + 1 <= totalPages;

  return (
    <Landmark labelKey="ui.pagination" className={className}>
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          <PageArrow
            href={hasPrevious ? hrefForPage(page - 1) : null}
            label="ui.prevPage"
            path="M10 4L6 8l4 4"
          />
        </li>
        {pageWindow(page, totalPages).map((item, i) =>
          item === "gap" ? (
            <li
              key={`gap-${i}`}
              aria-hidden
              className={cn(PAGINATION_ITEM_CLASSES, "text-ink-muted")}
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefForPage(item)}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  PAGINATION_ITEM_CLASSES,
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
        <li>
          <PageArrow
            href={hasNext ? hrefForPage(page + 1) : null}
            label="ui.nextPage"
            path="M6 4l4 4-4 4"
          />
        </li>
      </ul>
    </Landmark>
  );
}
