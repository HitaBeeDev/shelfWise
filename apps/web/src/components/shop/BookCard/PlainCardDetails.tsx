import type { ProductSummary } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { RatingStars } from "../RatingStars";

/**
 * Fixed rows, so every card in a row lines up: a two-line title area (a short title keeps
 * the space), one line each for author, format and rating.
 */
export function PlainCardDetails({
  book,
  children,
}: {
  book: ProductSummary;
  children?: ReactNode;
}) {
  return (
    <div className="mt-1 flex flex-1 flex-col">
      <h3
        className="line-clamp-2 min-h-[2lh] font-serif text-[1.0625rem] leading-snug text-ink"
        title={book.title}
      >
        <Link
          href={routes.book(book.slug)}
          className="decoration-1 underline-offset-2 group-hover:underline after:absolute after:inset-0 after:rounded-md focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ring"
        >
          {book.title}
        </Link>
      </h3>
      <p className="mt-0.5 line-clamp-1 text-sm text-ink-muted" title={book.authorNames}>
        {book.authorNames}
      </p>
      <p className="mt-1 text-xs text-ink-muted">
        <T k={`format.${book.format}`} /> · <T k={`bookLang.${book.language}`} />
      </p>
      <div className="mt-1 min-h-4">
        {book.ratingCount > 0 && <RatingStars rating={book.ratingAvg} count={book.ratingCount} />}
      </div>
      {children && <div className="mt-1.5 grid gap-1">{children}</div>}
    </div>
  );
}
