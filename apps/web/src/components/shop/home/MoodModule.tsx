"use client";

import { type KeyboardEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, T, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Mood } from "./discovery-data";

/** Each mood line's height: the indicator moves by exactly this per step. */
const ROW = "h-10";
const ROW_REM = 2.5;

/**
 * ★ Module C: reading by mood, on sage. The moods are a column of expressive serif
 * lines; a forest bar slides to the chosen one, which turns italic, and the top book for
 * that mood crossfades in below. Arrow keys move between moods. No request, no reload:
 * every mood's search ran on the server.
 */
export function MoodModule({ moods }: { moods: Mood[] }) {
  const t = useT();
  const id = useId();
  const [current, setCurrent] = useState(0);
  const mood = moods[current] ?? moods[0]!;
  const book = mood.books[0]!;

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + moods.length) % moods.length;
    setCurrent(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  return (
    <article
      id="moods"
      aria-labelledby="mood-title"
      className="flex h-full flex-col bg-accent-soft p-6 text-ink sm:p-8"
    >
      <div className="border-b border-ink/25 pb-3 text-sm">
        <h2 id="mood-title" className="font-medium">
          <T k="home.mood.title" />
        </h2>
      </div>

      <div className="relative mt-5">
        {/* The selection indicator: one bar that slides to the chosen mood. */}
        <span
          aria-hidden
          style={{ translate: `0 ${current * ROW_REM}rem` }}
          className={cn(
            "absolute top-0 left-0 w-0.5 bg-accent transition-[translate] duration-300 ease-emphasis",
            ROW,
          )}
        />
        <ul aria-label={t("home.mood.pick")}>
          {moods.map((m, i) => {
            const on = i === current;
            return (
              <li key={m.key}>
                <button
                  id={`${id}-${i}`}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCurrent(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "flex w-full items-center pl-4 text-left font-display text-[1.5rem] leading-none",
                    "transition-[color,translate] duration-200 ease-emphasis",
                    "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    ROW,
                    on ? "translate-x-1 text-accent italic" : "text-ink hover:translate-x-1",
                  )}
                >
                  {t(`mood.${m.key}.label`)}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* The mood's top book, crossfading when the mood changes. */}
      <div aria-live="polite" className="mt-auto pt-6">
        <Link
          key={mood.key}
          href={routes.book(book.slug)}
          className="group/rec grid grid-cols-[5rem_1fr] items-end gap-4 rounded-xs transition-[opacity,translate] duration-400 ease-emphasis focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring starting:translate-y-2 starting:opacity-0"
        >
          <span className="block overflow-hidden">
            <span className="block transition-transform duration-500 ease-emphasis group-hover/rec:scale-[1.03] motion-reduce:transition-none">
              <BookCover
                title={book.title}
                authorNames={book.authorNames}
                coverId={book.coverId}
                imageUrl={book.coverUrl}
                genreSlug={book.genre.slug}
                coverSize="M"
                sizes="80px"
              />
            </span>
          </span>
          <span className="grid gap-0.5">
            <span className="text-sm text-ink-muted">{t(`mood.${mood.key}.blurb`)}</span>
            <span className="line-clamp-2 font-display text-[1.25rem] leading-tight group-hover/rec:underline">
              {book.title}
            </span>
            <span className="line-clamp-1 text-sm">{book.authorNames}</span>
            <span className="text-sm font-medium tabular-nums">{formatCents(book.priceCents)}</span>
          </span>
        </Link>
        <Link
          href={routes.search(mood.q)}
          className="group/all mt-5 inline-flex items-center gap-1.5 rounded-xs text-sm underline decoration-ink/30 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("home.mood.seeAll", { count: mood.total })}
          <span
            aria-hidden
            className="transition-transform duration-200 ease-emphasis group-hover/all:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
