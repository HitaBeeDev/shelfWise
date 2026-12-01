"use client";

import { useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Link, useT } from "@/i18n/client";
import { coverColour } from "@/lib/cover-colour";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Pick } from "./home-data";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * ★ The signature gallery: six booksellers' picks, each in its own panel, side by side
 * and never overlapping. Pointing at a panel, or tabbing into it, gives it more of the
 * row (flex-grow, animated), floods it with the book's genre colour (the bookcloth
 * colours, each ≥7:1 with the light text) and reveals the title, author, price, the
 * staff's note and the actions; the others narrow but stay. Covers keep their 2:3
 * shape at every width. On phones it is a row you swipe, every panel open.
 */
export function BookGallery({ picks }: { picks: Pick[] }) {
  const t = useT();
  const [active, setActive] = useState(0);

  return (
    <ul
      aria-label={t("home.gallery.label")}
      className={cn(
        "-mx-6 flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto px-6 [&::-webkit-scrollbar]:hidden",
        "md:mx-0 md:h-[27rem] md:overflow-visible md:px-0 xl:h-[29rem]",
      )}
    >
      {picks.map(({ book, note }, i) => {
        const on = i === active;
        return (
          <li
            key={book.id}
            data-panel=""
            style={{ "--i": i, flexGrow: on ? 2.6 : 1 } as React.CSSProperties}
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            className={cn(
              "group/panel relative flex w-[78vw] shrink-0 snap-start flex-col overflow-hidden sm:w-[22rem]",
              "md:w-auto md:shrink md:basis-0",
              "transition-[flex-grow,background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              // Phones: every panel open, in its colour. Wider: only the chosen one.
              cn(coverColour(book.genre.slug), "text-cover-text"),
              !on && "md:bg-surface-sunken md:text-ink",
            )}
          >
            <div className="flex items-baseline justify-between gap-2 px-4 pt-4 text-xs font-semibold tabular-nums">
              <span>{pad(i + 1)}</span>
              <span className={cn("truncate uppercase", !on && "md:hidden")}>
                {book.genre.name}
              </span>
            </div>

            <div className="flex min-h-0 flex-1 gap-5 p-4 pt-3 md:items-end">
              <Link
                href={routes.book(book.slug)}
                className="block w-[44%] shrink-0 self-end rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current md:w-[min(100%,12.5rem)]"
              >
                <span className="block overflow-hidden">
                  <span className="block transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/panel:scale-[1.03] motion-reduce:transition-none">
                    <BookCover
                      title={book.title}
                      authorNames={book.authorNames}
                      coverId={book.coverId}
                      imageUrl={book.coverUrl}
                      genreSlug={book.genre.slug}
                      priority={i < 3}
                      sizes="(min-width: 768px) 200px, 34vw"
                    />
                  </span>
                </span>
                <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
              </Link>

              {/* The details: always on phones; on wider screens only in the open panel,
                  and display:none otherwise, so hidden buttons are never in the tab order. */}
              <div
                className={cn(
                  "flex min-w-0 flex-1 flex-col justify-end gap-2",
                  on ? "md:flex" : "md:hidden",
                  on &&
                    "md:transition-[opacity,translate] md:delay-150 md:duration-500 md:ease-[cubic-bezier(0.22,1,0.36,1)] md:starting:translate-y-2 md:starting:opacity-0",
                )}
              >
                <p
                  aria-hidden
                  className="line-clamp-3 text-[1.375rem] leading-[1.05] font-bold tracking-[-0.02em]"
                >
                  {book.title}
                </p>
                <p aria-hidden className="line-clamp-1 text-sm">
                  {book.authorNames}
                </p>
                <p className="line-clamp-3 font-editorial text-[1.0625rem] leading-snug italic">
                  “{note}”
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="mr-auto text-lg font-semibold tabular-nums">
                    {formatCents(book.priceCents)}
                  </span>
                  <WishlistButton book={book} />
                  <QuickAddButton book={book} />
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
