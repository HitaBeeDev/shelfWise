"use client";

import { useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { ShowcaseBook } from "./showcase";

export interface Mood {
  key: "dark" | "escape" | "think" | "past" | "edge" | "heart";
  /** The search that backs it, as run (German pages add "in German"). */
  q: string;
  total: number;
  books: ShowcaseBook[];
}

/**
 * ★ Moods as interactive typography: the moods are a list of large serif lines; choosing
 * one (click, tap, or arrow keys between them) swaps the books beside it, which rise in
 * with a short stagger. Every book and the "See all" link lead to real pages.
 */
export function MoodPicker({ moods }: { moods: Mood[] }) {
  const t = useT();
  const id = useId();
  const [current, setCurrent] = useState(0);
  const mood = moods[current] ?? moods[0]!;

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + moods.length) % moods.length;
    setCurrent(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
      <ul aria-label={t("home.mood.pick")} className="grid content-start lg:col-span-5">
        {moods.map((m, i) => {
          const on = i === current;
          return (
            <li key={m.key} className="border-b border-line first:border-t">
              <button
                id={`${id}-${i}`}
                type="button"
                aria-pressed={on}
                aria-controls={`${id}-books`}
                onClick={() => setCurrent(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn(
                  "group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 py-4 text-left sm:py-5",
                  "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <span
                  className={cn(
                    "font-serif text-[1.625rem] leading-tight transition-[color,translate] duration-(--motion-hover) ease-emphasis sm:text-[2rem]",
                    on
                      ? "translate-x-2 text-ink italic"
                      : "text-ink-muted group-hover:translate-x-1 group-hover:text-ink",
                  )}
                >
                  {t(`mood.${m.key}.label` as MessageKey)}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "text-lg transition-[opacity,translate] duration-(--motion-hover) ease-emphasis",
                    on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0",
                  )}
                >
                  →
                </span>
                <span
                  className={cn(
                    "col-span-2 text-sm text-ink-muted transition-[opacity,translate] duration-(--motion-hover)",
                    on ? "translate-x-2" : "",
                  )}
                >
                  {t(`mood.${m.key}.blurb` as MessageKey)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div id={`${id}-books`} aria-live="polite" className="grid content-start gap-6 lg:col-span-7">
        {/* Keyed by mood: a new choice replaces the row, and its books rise in turn. */}
        <ul key={mood.key} className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
          {mood.books.map((book, i) => (
            <li
              key={book.id}
              style={{ transitionDelay: `${i * 60}ms` }}
              className="transition-[opacity,translate] duration-(--motion-results) ease-emphasis starting:translate-y-3 starting:opacity-0"
            >
              <Link
                href={routes.book(book.slug)}
                className="group grid gap-3 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span className="block transition-transform duration-(--motion-hover) ease-emphasis group-hover:-translate-y-1.5">
                  <BookCover
                    title={book.title}
                    authorNames={book.authorNames}
                    coverId={book.coverId}
                    imageUrl={book.coverUrl}
                    genreSlug={book.genreSlug}
                    sizes="(min-width: 1024px) 180px, (min-width: 640px) 22vw, 44vw"
                  />
                </span>
                <span className="grid gap-0.5">
                  <span className="line-clamp-2 font-serif text-[1.0625rem] leading-snug text-ink group-hover:underline">
                    {book.title}
                  </span>
                  <span className="line-clamp-1 text-sm text-ink-muted">{book.authorNames}</span>
                  <span className="mt-1 text-sm font-medium text-ink tabular-nums">
                    {formatCents(book.priceCents)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-ink-muted">{t("home.mood.why")}</p>
          <Link
            href={routes.search(mood.q)}
            className="group/see inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline decoration-line-strong underline-offset-[6px] hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("home.mood.seeAll", { count: mood.total })}
            <span
              aria-hidden
              className="transition-transform duration-(--motion-hover) ease-emphasis group-hover/see:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
