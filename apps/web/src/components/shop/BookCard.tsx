import type { ProductSummary } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BookCover } from "./BookCover";
import { PriceTag } from "./PriceTag";
import { QuickAddButton } from "./QuickAddButton";
import { RatingStars } from "./RatingStars";
import { WishlistButton } from "./wishlist/WishlistButton";

interface BookCardProps {
  book: ProductSummary;
  /** `next/image` sizes for the cover; defaults fit the catalog grid. */
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Extra lines under the metadata (search's "why this result"). */
  children?: ReactNode;
  /**
   * The button over the cover's top-left corner: the wishlist heart by default, so saving
   * a book works the same on every shelf and grid. `null` for none (the reader's own
   * wishlist, which has its own controls).
   */
  coverAction?: ReactNode;
}

/**
 * One book in a grid or shelf. The whole card is one link (the title's ::after covers it),
 * with the quick-add button layered above it, so there's a single tab stop per book plus
 * the button, and no nested interactive elements.
 */
export function BookCard({
  book,
  sizes = "(min-width: 1280px) 200px, (min-width: 768px) 25vw, 45vw",
  priority,
  className,
  children,
  coverAction = <WishlistButton book={book} />,
}: BookCardProps) {
  // Only what changes a decision: plenty in stock is the norm here, so it says nothing.
  const availability =
    book.stock === 0
      ? { label: <T k="stock.out" />, tone: "text-ink-muted" }
      : book.stock <= 3
        ? { label: <T k="stock.few" vars={{ count: book.stock }} />, tone: "text-warning" }
        : null;

  return (
    <article className={cn("group relative flex h-full flex-col gap-2.5", className)}>
      {/* The cover is the card: no box around it. It lifts and its shadow deepens on hover. */}
      <div className="relative transition-[translate,filter] duration-(--motion-hover) ease-emphasis group-focus-within:-translate-y-1.5 group-hover:-translate-y-1.5 group-hover:drop-shadow-[0_14px_18px_rgb(var(--shadow-color)/0.16)] group-active:translate-y-0">
        <BookCover
          title={book.title}
          authorNames={book.authorNames}
          coverId={book.coverId}
          imageUrl={book.coverUrl}
          genreSlug={book.genre.slug}
          sizes={sizes}
          priority={priority}
        />
        {coverAction && <div className="absolute top-2 left-2 z-10">{coverAction}</div>}
      </div>

      {/* Fixed rows, so every card in a row lines up: a two-line title area (a short title
          keeps the space), one line each for author, format and rating. */}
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

      {/* Wraps: on a phone a 2-column card is ~160px, too narrow for the price with its
          tax note and the button side by side (the button stuck out and the page
          scrolled sideways). Then the button goes under the price. */}
      {availability && (
        <p className={cn("text-xs font-medium", availability.tone)}>{availability.label}</p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
        <PriceTag cents={book.priceCents} size="md" />
        <QuickAddButton book={book} className="relative z-10" />
      </div>
    </article>
  );
}
