"use client";

import Link from "next/link";
import { useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { ShowcaseBook } from "./showcase";

/**
 * Where each cover stands: one dominant book, two secondaries offset beside it, two more
 * behind them and partly out of frame. Phones keep the front three.
 */
const SLOTS = [
  { place: "left-[32%] top-[6%] w-[36%] z-30", tilt: "" },
  { place: "left-[9%] top-[17%] w-[28%] z-20", tilt: "-rotate-3" },
  { place: "left-[63%] top-[15%] w-[28%] z-20", tilt: "rotate-3" },
  { place: "-left-[3%] top-[8%] w-[21%] z-10 hidden sm:block", tilt: "-rotate-6" },
  { place: "left-[83%] top-[7%] w-[21%] z-10 hidden sm:block", tilt: "rotate-6" },
] as const;

const tones = {
  curated: "bg-apricot",
  search: "bg-accent-soft",
} as const;

interface CoverCompositionProps {
  /** Changes when the set changes, so the covers arrive again. */
  setKey: string;
  /** True for the set the page opened with: its main cover is the LCP image. */
  initial: boolean;
  books: ShowcaseBook[];
  tone: keyof typeof tones;
  /** Over the book in the caption: "Chosen by our booksellers", "Top match of 13". */
  eyebrow: string;
}

/**
 * ★ The hero's art-directed books: real catalog covers in depth, not a carousel. Hover or
 * keyboard focus brings a cover forward and names it in the caption; a click opens it.
 * Without hover (touch) the caption shows the main book, and every cover is still a link.
 * Nothing moves on its own; the covers only arrive when the set changes.
 */
export function CoverComposition({ setKey, initial, books, tone, eyebrow }: CoverCompositionProps) {
  const [active, setActive] = useState(0);
  const shown = books.slice(0, SLOTS.length);
  const current = shown[active] ?? shown[0];

  return (
    <div
      className={cn(
        "relative isolate aspect-[5/4] w-full overflow-hidden rounded-[1.75rem]",
        "transition-colors duration-(--motion-results) ease-page",
        tones[tone],
      )}
    >
      <ul aria-label={eyebrow} onPointerLeave={() => setActive(0)}>
        {shown.map((book, i) => {
          const slot = SLOTS[i]!;
          // The opening set's main cover only slides in: fading it would hold back the LCP.
          const arrive =
            i === 0 && initial
              ? "starting:translate-y-3"
              : "starting:translate-y-6 starting:opacity-0";
          return (
            <li
              key={`${setKey}-${book.id}`}
              className={cn(
                "absolute transition-[opacity,translate] duration-(--motion-hero) ease-emphasis",
                arrive,
                slot.place,
                i === active && "z-40",
              )}
              style={{ transitionDelay: `calc(var(--motion-stagger) * ${i})` }}
            >
              <Link
                href={routes.book(book.slug)}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-label={`${book.title} by ${book.authorNames}, ${formatCents(book.priceCents)}`}
                className={cn(
                  "block rounded-xs",
                  "transition-[translate,rotate,scale] duration-(--motion-hover) ease-emphasis",
                  "hover:-translate-y-2 hover:scale-[1.03] hover:rotate-0 focus-visible:-translate-y-2 focus-visible:rotate-0",
                  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                  slot.tilt,
                )}
              >
                <BookCover
                  title={book.title}
                  authorNames={book.authorNames}
                  coverId={book.coverId}
                  imageUrl={book.coverUrl}
                  genreSlug={book.genreSlug}
                  priority={i === 0 && initial}
                  sizes={
                    i === 0 ? "(min-width: 1024px) 260px, 36vw" : "(min-width: 1024px) 200px, 28vw"
                  }
                  className="shadow-[0_2px_4px_rgb(var(--shadow-color)/0.18),0_28px_48px_-16px_rgb(var(--shadow-color)/0.5)]"
                />
              </Link>
            </li>
          );
        })}
      </ul>

      {/* The caption: the main book, or the one under the pointer or focus. */}
      {current && (
        <div className="absolute inset-x-3 bottom-3 z-50 sm:inset-x-5 sm:bottom-5">
          <div
            key={`${setKey}-${current.id}`}
            className={cn(
              "flex items-center gap-4 rounded-lg bg-surface/95 px-4 py-3 shadow-md",
              "transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:translate-y-1 starting:opacity-0",
            )}
          >
            <div className="grid min-w-0 flex-1 gap-0.5">
              <p className="truncate text-xs font-medium text-ink-muted">{eyebrow}</p>
              <p className="truncate font-serif text-lg leading-snug text-ink">{current.title}</p>
              <p className="truncate text-sm text-ink-muted">
                {current.authorNames}
                <span aria-hidden> · </span>
                <span className="font-medium text-ink tabular-nums">
                  {formatCents(current.priceCents)}
                </span>
                <span aria-hidden> · </span>
                <span className={current.stock <= 3 ? "text-warning" : "text-success"}>
                  {current.stock === 0
                    ? "Out of stock"
                    : current.stock <= 3
                      ? `Only ${current.stock} left`
                      : "In stock"}
                </span>
              </p>
            </div>
            <Link
              href={routes.book(current.slug)}
              tabIndex={-1}
              aria-hidden
              className="hidden shrink-0 rounded-sm px-3 py-2 text-sm font-medium text-accent hover:bg-accent-soft sm:block"
            >
              View book →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
