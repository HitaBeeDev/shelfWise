import { cn } from "@/lib/utils";

import { BookCover } from "../BookCover/BookCover";
import { PriceTag } from "../PriceTag/PriceTag";
import { QuickAddButton } from "../QuickAddButton";
import { WishlistButton } from "../wishlist/WishlistButton";
import type { BookCardProps } from "./BookCard.types";
import { EditorialBookCard } from "./EditorialBookCard";
import { PlainCardDetails } from "./PlainCardDetails";
import { StockNote } from "./StockNote";

/**
 * The whole card is one link (the title's ::after), with the quick-add button layered
 * above it, so there are no nested interactive elements.
 */
export function BookCard({
  book,
  sizes = "(min-width: 1280px) 200px, (min-width: 768px) 25vw, 45vw",
  priority,
  className,
  children,
  coverAction,
  variant = "plain",
  tone,
}: BookCardProps) {
  if (variant === "editorial") {
    return (
      <EditorialBookCard
        book={book}
        sizes={sizes}
        priority={priority}
        className={className}
        tone={tone}
      />
    );
  }
  coverAction ??= <WishlistButton book={book} />;

  return (
    <article className={cn("group relative flex h-full flex-col gap-2.5", className)}>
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
      <PlainCardDetails book={book}>{children}</PlainCardDetails>
      {/* Wraps: on a phone a 2-column card is ~160px, too narrow for the price with its
          tax note and the button side by side (the button stuck out and the page
          scrolled sideways). Then the button goes under the price. */}
      <StockNote stock={book.stock} />
      <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
        <PriceTag cents={book.priceCents} size="md" />
        <QuickAddButton book={book} className="relative z-10" />
      </div>
    </article>
  );
}
