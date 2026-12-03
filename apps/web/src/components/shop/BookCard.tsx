import type { ProductSummary } from "@shelfwise/shared";
import type { CSSProperties, ReactNode } from "react";

import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BookCover } from "./BookCover";
import { Arrow } from "./home/Arrow";
import { type Tone, toneForBook } from "./home/gallery-tones";
import { formatCents, PriceTag, TaxNote } from "./PriceTag";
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
  /**
   * "editorial": the catalog's tile (see EditorialBookCard). Every other grid keeps the
   * plain card.
   */
  variant?: "plain" | "editorial";
  /** The editorial tile's field, when the grid chose it (tonesForBooks); else the book's own. */
  tone?: Tone;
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

/**
 * ★ The catalog's editorial tile, in the home page's language but quieter (the catalog is
 * for scanning and comparing, so the covers bring the colour):
 *
 * An artwork area in the book's soft genre environment (gallery-tones; a touch richer on
 * hover) with the whole cover contained on one baseline, and the square wishlist in its
 * corner; under it, on paper, the title in the heavy grotesk and the author as one
 * group, format and language, the rating (only when there are reviews), then a thin rule, the price with its tax and shipping note, and the full-
 * width lime "Add to cart →" (Added ✓ → View cart, the gallery's sequence).
 *
 * The price block is pinned to the tile's foot, so prices and buttons line up across a
 * row without reserving room for lines a book doesn't have. The whole tile is one link (the title's ::after), the heart and the button sit
 * above it. Hover or focus: the cover lifts 5px and grows 2.5%, the field richens, the
 * title is underlined and an arrow slides in beside it. New tiles (after a filter, sort
 * or page change) rise 8px into place; the first visible ones are unmasked upwards on the
 * catalog's first paint (CatalogMotion).
 */
function EditorialBookCard({
  book,
  sizes,
  priority,
  className,
  tone = toneForBook(book.id),
}: {
  book: ProductSummary;
  sizes: string;
  priority?: boolean;
  className?: string;
  tone?: Tone;
}) {
  const availability =
    book.stock === 0
      ? { label: <T k="stock.out" />, tone: "text-ink-muted" }
      : book.stock <= 3
        ? { label: <T k="stock.few" vars={{ count: book.stock }} />, tone: "text-warning" }
        : null;

  return (
    <article
      data-card=""
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className={cn("group/tile relative flex h-full flex-col", className)}
    >
      <div className="relative aspect-[5/6] bg-(--soft) transition-[background-color] duration-(--motion-standard) ease-page group-focus-within/tile:bg-[color-mix(in_srgb,var(--soft),var(--deep)_12%)] group-hover/tile:bg-[color-mix(in_srgb,var(--soft),var(--deep)_12%)] [@media(max-height:820px)]:aspect-square">
        <div data-tile-art="" className="absolute inset-x-[9%] top-[6%] bottom-[5%]">
          <span className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-[240ms] ease-page group-focus-within/tile:-translate-y-[5px] group-focus-within/tile:scale-[1.025] group-hover/tile:-translate-y-[5px] group-hover/tile:scale-[1.025] motion-reduce:scale-100!">
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              sizes={sizes}
              priority={priority}
              fit="contain"
              className="absolute inset-0 aspect-auto h-full"
            />
          </span>
        </div>
        <div className="absolute top-2 right-2 z-10">
          <WishlistButton
            book={book}
            className="size-8 rounded-none border border-[#171714] bg-[#f3f0e7] text-[#171714] shadow-none backdrop-blur-none transition-[background-color] duration-(--motion-fast) ease-page hover:scale-100 hover:bg-[#e6e1d4] hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-[#171714] [&_svg]:size-4 [&_svg]:transition-[scale] [&_svg]:duration-(--motion-fast) hover:[&_svg]:scale-[1.06]"
          />
        </div>
      </div>

      {/* Title and author 4px apart; format and language 6px under them; the rating 4px
          under that, only when there are reviews (no line is kept for a missing one);
          then, at least 12px down and pinned to the tile's foot so every row's prices and
          buttons line up, the rule, the price with its note, and the button. The spare
          room of a shorter tile sits above the rule, never inside the text. */}
      <div className="flex flex-1 flex-col pt-3">
        <div className="grid content-start gap-1">
          <h3
            className="line-clamp-2 text-[0.9375rem] leading-[1.25] font-bold tracking-[-0.01em] text-ink"
            title={book.title}
          >
            <Link
              href={routes.book(book.slug)}
              className="underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/tile:decoration-current after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ink"
            >
              {book.title}
            </Link>
            <Arrow className="-mr-4 ml-1 inline size-3 -translate-x-1 align-[-0.05em] opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/tile:translate-x-0 group-hover/tile:opacity-100" />
          </h3>
          <p className="line-clamp-1 text-[0.8125rem] text-ink-muted" title={book.authorNames}>
            {book.authorNames}
          </p>
        </div>
        <p className="mt-1.5 text-[0.6875rem] font-semibold tracking-[0.02em] text-ink-muted uppercase">
          <T k={`format.${book.format}`} /> · <T k={`bookLang.${book.language}`} />
        </p>
        {book.ratingCount > 0 && (
          <div className="mt-1 text-xs">
            <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
          </div>
        )}

        <div className="mt-auto pt-3">
          <div className="grid gap-2 border-t border-ink/20 pt-2.5">
            {availability && (
              <p className={cn("text-xs font-medium", availability.tone)}>{availability.label}</p>
            )}
            <div className="grid gap-1">
              <span className="text-[1.25rem] leading-none font-black tracking-[-0.02em] tabular-nums">
                {formatCents(book.priceCents)}
              </span>
              <TaxNote className="relative z-10 text-[0.6875rem] leading-snug" />
            </div>
            <QuickAddButton
              book={book}
              withArrow
              spread
              className="relative z-10 mt-0.5 min-h-10 w-full rounded-none border border-ink bg-transparent px-3 py-1 text-center text-xs leading-tight font-bold tracking-[0.02em] whitespace-normal text-ink uppercase hover:bg-transparent hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-ink data-[stage=added]:text-[#171714]"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
