import type { ProductSummary } from "@shelfwise/shared";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/Badge";
import { FORMAT_LABEL, LANGUAGE_LABEL, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BookCover } from "./BookCover";
import { PriceTag } from "./PriceTag";
import { QuickAddButton } from "./QuickAddButton";
import { RatingStars } from "./RatingStars";

interface BookCardProps {
  book: ProductSummary;
  /** `next/image` sizes for the cover; defaults fit the catalog grid. */
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Extra lines under the metadata (search's "why this result"). */
  children?: ReactNode;
  /** A button over the cover's top-left corner (search's wishlist heart). */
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
  coverAction,
}: BookCardProps) {
  const lowStock = book.stock > 0 && book.stock <= 3;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col gap-3 rounded-md p-2 transition-colors duration-150",
        "focus-within:bg-surface hover:bg-surface",
        className,
      )}
    >
      <div className="relative">
        <BookCover
          title={book.title}
          authorNames={book.authorNames}
          coverId={book.coverId}
          imageUrl={book.coverUrl}
          genreSlug={book.genre.slug}
          sizes={sizes}
          priority={priority}
          className="transition-transform duration-300 ease-page group-hover:-translate-y-1 motion-reduce:transition-none"
        />
        {coverAction && <div className="absolute top-2 left-2 z-10">{coverAction}</div>}
        {lowStock && (
          <Badge variant="warning" className="absolute top-2 right-2 shadow-sm">
            Only {book.stock} left
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1">
        <h3 className="line-clamp-2 font-serif text-base leading-snug text-ink">
          <Link
            href={routes.book(book.slug)}
            className="after:absolute after:inset-0 after:rounded-md focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-ring"
          >
            {book.title}
          </Link>
        </h3>
        <p className="line-clamp-1 text-sm text-ink-muted">{book.authorNames}</p>
        <p className="text-xs text-ink-muted">
          {FORMAT_LABEL[book.format]} ·{" "}
          <span lang={book.language}>{LANGUAGE_LABEL[book.language]}</span>
        </p>
        {book.ratingCount > 0 && <RatingStars rating={book.ratingAvg} count={book.ratingCount} />}
        {children}
      </div>

      {/* Wraps: on a phone a 2-column card is ~160px, too narrow for the price with its
          tax note and the button side by side (the button stuck out and the page
          scrolled sideways). Then the button goes under the price. */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <PriceTag cents={book.priceCents} size="sm" />
        <QuickAddButton book={book} className="relative z-10" />
      </div>
    </article>
  );
}
