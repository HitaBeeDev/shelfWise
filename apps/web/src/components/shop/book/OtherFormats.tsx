import type { BookDetail } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * The edition switcher at the top of the buy box: every edition of the same work, this
 * one included and marked, so paperback €12 · hardcover €24 can be compared side by side
 * before anything else. Nothing when the work has only this edition.
 */
export function OtherFormats({ book }: { book: BookDetail }) {
  if (book.otherEditions.length === 0) return null;
  const editions = [
    {
      slug: book.slug,
      format: book.format,
      language: book.language,
      priceCents: book.priceCents,
      stock: book.stock,
      outOfPrint: book.outOfPrint,
      current: true,
    },
    ...book.otherEditions.map((e) => ({ ...e, current: false })),
  ];

  return (
    <section aria-labelledby="formats-heading" className="grid gap-2">
      <h2
        id="formats-heading"
        className="text-xs font-semibold tracking-wider text-ink-muted uppercase"
      >
        <T k="formats.title" />
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {editions.map((edition) => {
          const content = (
            <>
              <span className="grid">
                <span className="font-medium text-ink">
                  <T k={`format.${edition.format}.label`} />
                </span>
                <span className="text-xs text-ink-muted">
                  <T k={`language.${edition.language}`} />
                  {edition.stock === 0 && (
                    <>
                      {" · "}
                      <T k={edition.outOfPrint ? "formats.outOfPrint" : "formats.unavailable"} />
                    </>
                  )}
                </span>
              </span>
              <span className="font-serif font-semibold text-ink tabular-nums">
                {formatCents(edition.priceCents)}
              </span>
            </>
          );
          const classes = cn(
            "flex items-center justify-between gap-3 rounded-sm border px-3 py-2.5 text-sm",
            edition.current
              ? "border-ink bg-surface ring-1 ring-ink"
              : "border-line-strong hover:border-ink focus-visible:outline-2 focus-visible:outline-ring",
          );
          return (
            <li key={edition.slug}>
              {edition.current ? (
                <div aria-current="true" className={classes}>
                  {content}
                </div>
              ) : (
                <Link href={routes.book(edition.slug)} className={classes}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
