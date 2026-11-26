"use client";

import Link from "next/link";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { SpotlightCollection } from "./showcase";

/**
 * Where a cover stands, by its distance from the selected book: the selected one in front
 * and centre, its neighbours either side and a little behind, the next ones further out.
 * Overlap is kept to about a third of a cover so every book stays recognisable.
 * Phones show the front three; the outer two fade out of the way.
 */
const SLOTS = {
  center: "left-[25%] sm:left-[30%] top-[2%] w-[50%] sm:w-[40%] rotate-0 z-30",
  right1: "left-[67%] sm:left-[62%] top-[14%] w-[31%] sm:w-[24%] rotate-3 z-20",
  left1: "left-[2%] sm:left-[14%] top-[14%] w-[31%] sm:w-[24%] -rotate-3 z-20",
  right2:
    "left-[79%] top-[25%] w-[19%] rotate-4 z-10 max-sm:invisible max-sm:opacity-0 max-sm:left-[90%]",
  left2:
    "left-[2%] top-[25%] w-[19%] -rotate-4 z-10 max-sm:invisible max-sm:opacity-0 max-sm:-left-[10%]",
} as const;

/** Offset from the selected book (0 … n-1) → slot: right side first, then the left. */
function slotFor(offset: number, count: number): keyof typeof SLOTS {
  if (offset === 0) return "center";
  const rightSide = Math.ceil((count - 1) / 2);
  if (offset <= rightSide) return offset === 1 ? "right1" : "right2";
  return count - offset === 1 ? "left1" : "left2";
}

const pad = (n: number) => String(n).padStart(2, "0");

const stockText = (stock: number) =>
  stock === 0 ? "Out of stock" : stock <= 3 ? `Only ${stock} left` : "In stock";

/**
 * ★ The hero's editorial spotlight: one book in front, the rest of the collection
 * beside it, each one selectable. Choosing a book (click, tap, ← →, or the arrows) brings it
 * forward while the others take their new places; its title, author, edition, price and
 * stock change in the same render, so the details never lag behind the cover.
 * The front cover opens the book. Nothing moves on its own.
 */
export function BookSpotlight({ collections }: { collections: SpotlightCollection[] }) {
  const id = useId();
  const [collectionIndex, setCollectionIndex] = useState(0);
  const [active, setActive] = useState(0);
  // Set when a cover was chosen with a click or a key: focus then follows it to the front.
  const focusFront = useRef(false);

  const collection = collections[collectionIndex] ?? collections[0];
  const books = collection?.books ?? [];
  const book = books[active] ?? books[0];

  useEffect(() => {
    if (!focusFront.current) return;
    focusFront.current = false;
    document.getElementById(`${id}-front`)?.focus({ preventScroll: true });
  }, [active, id]);

  if (!collection || !book) return null;

  const select = (index: number, moveFocus = false) => {
    focusFront.current = moveFocus;
    setActive((index + books.length) % books.length);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    select(active + (e.key === "ArrowRight" ? 1 : -1), true);
  };

  return (
    <div className="grid gap-5">
      {/* Which collection: editorial shelves, never search results. */}
      {collections.length > 1 && (
        <div role="group" aria-label="Collections" className="flex flex-wrap justify-center gap-1">
          {collections.map((c, i) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={i === collectionIndex}
              onClick={() => {
                setCollectionIndex(i);
                setActive(0);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium",
                "transition-[background-color,color,scale] duration-(--motion-press) active:scale-[0.97]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                i === collectionIndex
                  ? "bg-ink text-paper"
                  : "text-ink-muted hover:bg-surface-sunken hover:text-ink",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* The stage: its own stacking context, so covers never rise over the sticky header. */}
      <div className="relative isolate">
        {/* A soft floor under the front book: the only colour the stage adds. */}
        <div
          aria-hidden
          className="absolute inset-x-[18%] bottom-0 h-[34%] rounded-[50%] bg-apricot opacity-70 blur-2xl"
        />
        <ul
          aria-label={`${collection.label}, ${books.length} books`}
          onKeyDown={onKeyDown}
          className="relative aspect-[10/9] sm:aspect-[16/10]"
        >
          {books.map((b, i) => {
            const offset = (i - active + books.length) % books.length;
            const slot = slotFor(offset, books.length);
            const front = offset === 0;
            const cover = (
              <BookCover
                title={b.title}
                authorNames={b.authorNames}
                coverId={b.coverId}
                imageUrl={b.coverUrl}
                genreSlug={b.genreSlug}
                priority={i === 0 && collectionIndex === 0}
                sizes="(min-width: 1024px) 280px, 50vw"
                className={cn(
                  "transition-shadow duration-(--motion-hover)",
                  front
                    ? "shadow-[0_2px_4px_rgb(var(--shadow-color)/0.16),0_32px_56px_-18px_rgb(var(--shadow-color)/0.55)]"
                    : "shadow-[0_1px_3px_rgb(var(--shadow-color)/0.14),0_16px_32px_-14px_rgb(var(--shadow-color)/0.4)] group-hover:shadow-[0_2px_4px_rgb(var(--shadow-color)/0.16),0_24px_40px_-14px_rgb(var(--shadow-color)/0.5)]",
                )}
              />
            );
            return (
              <li
                key={`${collection.slug}-${b.id}`}
                className={cn(
                  "absolute",
                  // Moving between places: the selection's transition.
                  "transition-[left,top,width,rotate,opacity,visibility] duration-(--motion-results) ease-emphasis",
                  // Arriving with a new collection: a short rise, one after another.
                  "starting:translate-y-6 starting:opacity-0",
                  SLOTS[slot],
                )}
              >
                {front ? (
                  <Link
                    id={`${id}-front`}
                    href={routes.book(b.slug)}
                    aria-label={`Open ${b.title} by ${b.authorNames}`}
                    className="block rounded-xs transition-[translate] duration-(--motion-hover) ease-emphasis hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                  >
                    {cover}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => select(i, true)}
                    aria-label={`Show ${b.title} by ${b.authorNames}`}
                    className="group block w-full cursor-pointer rounded-xs transition-[translate] duration-(--motion-hover) ease-emphasis hover:-translate-y-2 focus-visible:-translate-y-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                  >
                    {cover}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* The front book's details, tied to it: all from the same catalog item. */}
      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-6">
        <div key={`${collection.slug}-${book.id}`} className={cn("grid min-w-0 gap-1", swap)}>
          <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
            {collection.label}
            <span aria-hidden> · </span>
            <span className="tabular-nums">
              {pad(active + 1)} / {pad(books.length)}
            </span>
          </p>
          <p className="truncate font-serif text-2xl leading-tight text-ink">{book.title}</p>
          <p className="truncate text-sm text-ink-muted">
            {book.authorNames}
            <span aria-hidden> · </span>
            {book.genreName}
            <span aria-hidden> · </span>
            {book.format}
          </p>
          <p className="mt-1 flex items-baseline gap-3 text-sm">
            <span className="text-lg font-semibold text-ink tabular-nums">
              {formatCents(book.priceCents)}
            </span>
            <span className={book.stock <= 3 ? "text-warning" : "text-success"}>
              {stockText(book.stock)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {books.length > 1 &&
            ([-1, 1] as const).map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => select(active + step)}
                aria-label={step === -1 ? "Previous book" : "Next book"}
                className={cn(
                  "grid size-11 place-items-center rounded-full border border-line-strong bg-surface text-ink",
                  "transition-[border-color,scale] duration-(--motion-press) hover:border-ink active:scale-95",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className={cn("size-4", step === -1 && "rotate-180")}
                >
                  <path
                    d="M6 3l5 5-5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            ))}
          <Link
            href={routes.book(book.slug)}
            className={cn(
              "group/explore inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-sm font-medium text-paper",
              "transition-[background-color,scale] duration-(--motion-press) hover:bg-ink/85 active:scale-[0.97]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            )}
          >
            Explore this book
            <span
              aria-hidden
              className="transition-transform duration-(--motion-hover) group-hover/explore:translate-x-0.5"
            >
              →
            </span>
          </Link>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {`${active + 1} of ${books.length}: ${book.title} by ${book.authorNames}, ${formatCents(book.priceCents)}, ${stockText(book.stock)}`}
      </p>
      <p className="-mt-2 text-sm text-ink-muted">
        Choose a cover to bring it forward.{" "}
        <Link
          href={collection.href}
          className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          See the whole collection
        </Link>
      </p>
    </div>
  );
}

/** The details' change: the old ones go, the new ones rise in. */
const swap =
  "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:translate-y-1 starting:opacity-0";
