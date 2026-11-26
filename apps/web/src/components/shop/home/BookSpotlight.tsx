"use client";

import Link from "next/link";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { SpotlightCollection } from "./showcase";

/**
 * Where a cover stands, by its distance from the selected book. Desktop: the front book
 * is 36% of the stage (about 240px), its neighbours 22% (about 150px), the outer pair 17%;
 * each overlaps the next by about a fifth, so every cover stays recognisable. Phones:
 * the front book and its two neighbours; the outer pair steps out of the way.
 */
const SLOTS = {
  center: "left-[27%] sm:left-[32%] top-0 w-[46%] sm:w-[36%] rotate-0 z-30",
  right1: "left-[69%] sm:left-[63.5%] top-[9%] w-[28%] sm:w-[22%] rotate-3 z-20",
  left1: "left-[3%] sm:left-[14.5%] top-[9%] w-[28%] sm:w-[22%] -rotate-3 z-20",
  right2:
    "left-[82%] top-[17%] w-[17%] rotate-4 z-10 max-sm:invisible max-sm:left-[100%] max-sm:opacity-0",
  left2:
    "left-[1%] top-[17%] w-[17%] -rotate-4 z-10 max-sm:invisible max-sm:-left-[20%] max-sm:opacity-0",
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

/** A horizontal swipe longer than this (px) changes the book on touch screens. */
const SWIPE = 40;

/** The shared look of the small round controls and pills in the hero. */
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * ★ The hero's editorial spotlight, one group: the collection tabs and position on top,
 * the covers, and the front book's details right under it. Any cover can be chosen
 * (click, tap, swipe, ← → or the arrows): it comes forward while the others keep their
 * order around it, and its title, author, edition, price, stock and link change in the
 * same render, so a cover is never shown with another book's price. The front cover and
 * "Explore this book" open it at once. Nothing moves on its own.
 */
export function BookSpotlight({ collections }: { collections: SpotlightCollection[] }) {
  const id = useId();
  const [collectionIndex, setCollectionIndex] = useState(0);
  const [active, setActive] = useState(0);
  // Set when a cover was chosen directly: focus then follows it to the front.
  const focusFront = useRef(false);
  const touchStart = useRef<number | null>(null);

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

  const chooseCollection = (index: number) => {
    setCollectionIndex(index);
    setActive(0);
  };

  const onStageKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    select(active + (e.key === "ArrowRight" ? 1 : -1), true);
  };

  // Tabs: ← → move between collections and select them (automatic activation).
  const onTabKeyDown = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + collections.length) % collections.length;
    chooseCollection(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };

  return (
    <div className="grid gap-4">
      {/* Top row: which collection, where we are in it, and the arrows. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Collections"
          className="-mx-1 flex max-w-full [scrollbar-width:none] gap-1.5 overflow-x-auto px-1 py-1 sm:flex-wrap sm:overflow-visible"
        >
          {collections.map((c, i) => {
            const selected = i === collectionIndex;
            return (
              <button
                key={c.slug}
                id={`${id}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => chooseCollection(i)}
                onKeyDown={(e) => onTabKeyDown(e, i)}
                className={cn(
                  "h-8 shrink-0 rounded-full border px-3.5 text-[0.8125rem] font-medium",
                  "transition-[background-color,border-color,color,scale] duration-(--motion-press) active:scale-[0.97]",
                  focusRing,
                  selected
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-surface text-ink hover:border-ink",
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        {books.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="mr-1 text-sm text-ink-muted tabular-nums">
              <span className="font-medium text-ink">{pad(active + 1)}</span> / {pad(books.length)}
            </span>
            {([-1, 1] as const).map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => select(active + step)}
                aria-label={step === -1 ? "Previous book" : "Next book"}
                aria-controls={`${id}-panel`}
                className={cn(
                  "grid size-9 place-items-center rounded-full border border-line bg-surface text-ink",
                  "transition-[border-color,scale] duration-(--motion-press) hover:border-ink active:scale-95",
                  focusRing,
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
          </div>
        )}
      </div>

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${collectionIndex}`}
        className="grid gap-4"
      >
        {/* The stage: its own stacking context, so covers never rise over the sticky header. */}
        <div
          className="relative isolate"
          onTouchStart={(e) => (touchStart.current = e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            const start = touchStart.current;
            const end = e.changedTouches[0]?.clientX;
            touchStart.current = null;
            if (start === null || end === undefined || Math.abs(end - start) < SWIPE) return;
            select(active + (end < start ? 1 : -1));
          }}
        >
          {/* A faint floor under the front book: the only colour the stage adds. */}
          <div
            aria-hidden
            className="absolute inset-x-[22%] -bottom-[4%] h-[30%] rounded-[50%] bg-apricot opacity-60 blur-2xl"
          />
          <ul
            key={collection.slug}
            aria-label={`${collection.label}: ${books.length} books. Choose one to see its details.`}
            onKeyDown={onStageKeyDown}
            className="relative aspect-[4/3] sm:aspect-[7/4]"
          >
            {books.map((b, i) => {
              const offset = (i - active + books.length) % books.length;
              const front = offset === 0;
              return (
                <li
                  key={b.id}
                  className={cn(
                    "absolute",
                    // Changing places: the selection's 360ms move.
                    "transition-[left,top,width,rotate,opacity,visibility] duration-(--motion-results) ease-emphasis",
                    // A new collection arrives as a group: a short rise and fade.
                    "starting:translate-y-4 starting:opacity-0",
                    // Hovered, a side cover stands a little prouder, still behind the front one.
                    !front && "has-hover:z-25 has-focus-visible:z-25",
                    SLOTS[slotFor(offset, books.length)],
                  )}
                >
                  {front ? (
                    <Link
                      id={`${id}-front`}
                      href={routes.book(b.slug)}
                      aria-label={`Open ${b.title} by ${b.authorNames}`}
                      className={cn(
                        "block rounded-xs transition-[translate] duration-(--motion-hover) ease-emphasis hover:-translate-y-1",
                        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                      )}
                    >
                      <Cover book={b} front priority={i === 0 && collectionIndex === 0} />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => select(i, true)}
                      aria-label={`Show ${b.title} by ${b.authorNames}`}
                      className={cn(
                        "group/cover relative block w-full cursor-pointer rounded-xs",
                        "transition-[translate] duration-(--motion-hover) ease-emphasis hover:-translate-y-2 focus-visible:-translate-y-2",
                        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                      )}
                    >
                      <Cover book={b} />
                      {/* The cue: shown on hover and focus, always on touch screens. */}
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-x-0 bottom-2 mx-auto w-max rounded-full bg-surface/95 px-2.5 py-1 text-xs font-medium text-ink shadow-sm",
                          "translate-y-1 opacity-0 transition-[opacity,translate] duration-(--motion-hover)",
                          "group-hover/cover:translate-y-0 group-hover/cover:opacity-100 group-focus-visible/cover:translate-y-0 group-focus-visible/cover:opacity-100",
                          "pointer-coarse:translate-y-0 pointer-coarse:opacity-100",
                        )}
                      >
                        View
                      </span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* The front book's details, directly under it: all from the same catalog item. */}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-6">
          <div key={`${collection.slug}-${book.id}`} className={cn("grid min-w-0 gap-1", swap)}>
            <p className="truncate font-serif text-[1.625rem] leading-tight text-ink">
              {book.title}
            </p>
            <p className="truncate text-sm text-ink-muted">
              {book.authorNames}
              <span aria-hidden> · </span>
              {book.genreName}
              <span aria-hidden> · </span>
              {book.format}
            </p>
            <p className="mt-1 flex items-baseline gap-3">
              <span className="text-xl font-semibold text-ink tabular-nums">
                {formatCents(book.priceCents)}
              </span>
              <span className={cn("text-sm", book.stock <= 3 ? "text-warning" : "text-success")}>
                {stockText(book.stock)}
              </span>
            </p>
          </div>
          <div className="grid justify-items-start gap-2 sm:justify-items-end">
            <Link
              href={routes.book(book.slug)}
              className={cn(
                "group/explore inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-sm font-medium text-paper",
                "transition-[background-color,scale] duration-(--motion-press) hover:bg-ink/85 active:scale-[0.97]",
                focusRing,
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
            <Link
              href={collection.href}
              className={cn(
                "rounded-sm text-sm text-ink-muted underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink",
                focusRing,
              )}
            >
              See the whole collection
            </Link>
          </div>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {`${collection.label}, ${active + 1} of ${books.length}: ${book.title} by ${book.authorNames}, ${formatCents(book.priceCents)}, ${stockText(book.stock)}`}
      </p>
    </div>
  );
}

function Cover({
  book,
  front = false,
  priority = false,
}: {
  book: SpotlightCollection["books"][number];
  front?: boolean;
  priority?: boolean;
}) {
  return (
    <BookCover
      title={book.title}
      authorNames={book.authorNames}
      coverId={book.coverId}
      imageUrl={book.coverUrl}
      genreSlug={book.genreSlug}
      priority={priority}
      sizes="(min-width: 1024px) 240px, 46vw"
      className={cn(
        "transition-shadow duration-(--motion-hover)",
        front
          ? "shadow-[0_2px_4px_rgb(var(--shadow-color)/0.16),0_28px_48px_-16px_rgb(var(--shadow-color)/0.55)]"
          : "shadow-[0_1px_3px_rgb(var(--shadow-color)/0.14),0_14px_28px_-12px_rgb(var(--shadow-color)/0.4)] group-hover/cover:shadow-[0_2px_4px_rgb(var(--shadow-color)/0.16),0_26px_40px_-14px_rgb(var(--shadow-color)/0.55)]",
      )}
    />
  );
}

/** The details' change: the new ones rise in as one block. */
const swap =
  "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:translate-y-1 starting:opacity-0";
