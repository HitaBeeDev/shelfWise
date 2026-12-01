"use client";

import { useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, T, useT } from "@/i18n/client";
import { coverColour } from "@/lib/cover-colour";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Pick } from "./discovery-data";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * ★ Module A: the booksellers' pick. The field takes the book's genre colour (the same
 * deep bookcloth the fallback covers use, each ≥7:1 with the ivory text), and numbered
 * entries (01–04, not arrows) change the book: field, cover, title and the staff's note
 * change together, the cover revealed through a mask and the words rising in.
 */
export function FeaturedPick({ picks }: { picks: Pick[] }) {
  const t = useT();
  const [current, setCurrent] = useState(0);
  const pick = picks[current] ?? picks[0]!;
  const { book } = pick;

  return (
    <article
      aria-labelledby="pick-title"
      className={cn(
        "group/pick relative grid h-full overflow-hidden text-cover-text",
        "transition-[background-color] duration-700 ease-page",
        coverColour(book.genre.slug),
      )}
    >
      <div className="grid h-full gap-8 p-6 sm:grid-cols-[1fr_minmax(0,42%)] sm:p-8 xl:p-10">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-baseline justify-between gap-4 border-b border-cover-text/30 pb-3 text-sm">
            <p className="font-medium">
              <T k="home.pick.eyebrow" />
            </p>
            {picks.length > 1 && (
              <ul aria-label={t("home.pick.choose")} className="flex gap-3 tabular-nums">
                {picks.map((p, i) => (
                  <li key={p.book.id}>
                    <button
                      type="button"
                      aria-pressed={i === current}
                      aria-label={t("home.pick.show", { title: p.book.title })}
                      onClick={() => setCurrent(i)}
                      className={cn(
                        "relative py-1 transition-opacity duration-200",
                        "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-300 after:ease-emphasis",
                        "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
                        i === current
                          ? "opacity-100 after:scale-x-100"
                          : "opacity-60 after:scale-x-0 hover:opacity-100",
                      )}
                    >
                      {pad(i + 1)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Keyed by book: a new pick replaces the words, which rise in. */}
          <div
            key={book.id}
            className="flex flex-1 flex-col gap-5 pt-8 transition-[opacity,translate] duration-500 ease-emphasis starting:translate-y-3 starting:opacity-0"
          >
            <h2
              id="pick-title"
              className="font-display text-[clamp(2.25rem,1.4rem+1.9vw,3.5rem)] leading-[0.98] tracking-[-0.015em] text-balance"
            >
              <Link
                href={routes.book(book.slug)}
                className="rounded-xs decoration-1 underline-offset-[0.15em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
              >
                {book.title}
              </Link>
            </h2>
            <p className="text-sm opacity-80">{book.authorNames}</p>
            <blockquote className="max-w-md font-display text-[1.375rem] leading-snug text-pretty italic">
              “{pick.note}”
            </blockquote>

            <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-4">
              <span className="text-lg font-medium tabular-nums">
                {formatCents(book.priceCents)}
              </span>
              <Link
                href={routes.book(book.slug)}
                className="group/cta inline-flex h-11 items-center gap-3 rounded-xs bg-cover-text px-5 text-sm font-medium text-ink transition-[gap] duration-200 ease-emphasis hover:gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                <T k="home.pick.cta" />
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* One cover, upright and whole, revealed through a mask when the pick changes. */}
        <div className="flex items-center justify-center sm:items-end">
          <Link
            key={book.id}
            href={routes.book(book.slug)}
            tabIndex={-1}
            aria-hidden
            className={cn(
              "block w-[58%] max-w-[17rem] sm:w-full",
              "transition-[clip-path,translate,scale] duration-700 ease-emphasis motion-reduce:transition-none",
              "starting:translate-y-4 starting:[clip-path:inset(100%_0_0_0)]",
              "[clip-path:inset(0_0_0_0)] group-hover/pick:scale-[1.02]",
            )}
          >
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              priority={current === 0}
              sizes="(min-width: 1024px) 272px, (min-width: 640px) 36vw, 58vw"
              className="shadow-[0_1px_2px_rgb(0_0_0/0.25),0_24px_48px_-24px_rgb(0_0_0/0.6)]"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
