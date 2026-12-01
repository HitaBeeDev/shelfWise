"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { type KeyboardEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { RatingStars } from "@/components/shop/RatingStars";
import { Link, useT } from "@/i18n/client";
import { coverColour } from "@/lib/cover-colour";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Spine thickness from the page count: a slim novella to a doorstop, in px. */
function spineWidth(pages: number) {
  return Math.round(28 + (Math.min(pages, 1000) / 1000) * 38);
}

/** A small, stable height difference per book, so the row reads as real books. */
function spineHeight(book: ProductSummary) {
  let hash = 0;
  for (const char of book.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const base = book.format === "HARDCOVER" ? 100 : 88;
  return base - (hash % 7);
}

/**
 * ★ The signature shelf: books stand as spines, as thick as their page count, coloured by
 * genre (the same bookcloth colours as the fallback covers). Pointing at a spine, or
 * moving along with the arrow keys, pulls that book forward and shows its cover and
 * details in the panel; the books around it stay put. Each spine is a link to its book.
 * On phones the shelf scrolls sideways and a tap opens the book.
 */
export function InteractiveBookshelf({ books }: { books: ProductSummary[] }) {
  const t = useT();
  const id = useId();
  const [active, setActive] = useState(0);
  const book = books[active] ?? books[0]!;

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + books.length) % books.length;
    setActive(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  return (
    <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-8">
        <ul
          aria-label={t("home.shelf.label")}
          className="-mx-5 flex h-[22rem] [scrollbar-width:none] items-end gap-[3px] overflow-x-auto px-5 pt-6 sm:mx-0 sm:px-2 [&::-webkit-scrollbar]:hidden"
        >
          {books.map((b, i) => {
            const on = i === active;
            return (
              <li
                key={b.id}
                className="flex h-full shrink-0 items-end"
                style={{ width: spineWidth(b.pages) }}
              >
                <Link
                  id={`${id}-${i}`}
                  href={routes.book(b.slug)}
                  aria-label={`${b.title}, ${b.authorNames}`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  style={{ height: `${spineHeight(b)}%` }}
                  className={cn(
                    "relative flex w-full flex-col items-center justify-between overflow-hidden rounded-[2px] py-4 text-cover-text",
                    "shadow-[inset_-3px_0_6px_rgb(0_0_0/0.25),inset_2px_0_2px_rgb(255_255_255/0.08)]",
                    "transition-[translate,box-shadow] duration-(--motion-hover) ease-emphasis motion-reduce:transition-none",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    on &&
                      "-translate-y-4 shadow-[inset_-3px_0_6px_rgb(0_0_0/0.25),0_16px_24px_-8px_rgb(var(--shadow-color)/0.45)]",
                    coverColour(b.genre.slug),
                  )}
                >
                  <span aria-hidden className="h-px w-3/5 bg-cover-text/45" />
                  <span
                    aria-hidden
                    className="line-clamp-1 max-h-[78%] font-serif text-[0.9375rem] leading-none [writing-mode:vertical-rl]"
                  >
                    {b.title}
                  </span>
                  <span aria-hidden className="h-px w-3/5 bg-cover-text/45" />
                </Link>
              </li>
            );
          })}
        </ul>
        {/* The shelf board. */}
        <div aria-hidden className="relative h-3 rounded-[2px] bg-bronze/55">
          <div className="absolute inset-x-2 top-full h-4 rounded-[50%] bg-ink/[0.08] blur-md" />
        </div>
      </div>

      {/* The book in hand. Its text is also each spine's label, so screen readers hear it
          once, from the spine; this panel is what sighted readers see. */}
      <div aria-hidden className="lg:col-span-4">
        <div
          key={book.id}
          className="grid grid-cols-[7rem_1fr] items-end gap-5 transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:translate-y-2 starting:opacity-0"
        >
          <BookCover
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            imageUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            sizes="112px"
          />
          <div className="grid gap-1.5">
            <p className="line-clamp-3 font-serif text-[1.375rem] leading-tight text-ink">
              {book.title}
            </p>
            <p className="line-clamp-1 text-sm text-ink-muted">{book.authorNames}</p>
            <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
            <p className="text-sm text-ink-muted">
              {t("home.shelf.pages", { pages: book.pages })} · {t(`format.${book.format}`)}
            </p>
            <p className="mt-1 font-medium text-ink tabular-nums">{formatCents(book.priceCents)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
