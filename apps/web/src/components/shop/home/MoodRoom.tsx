"use client";

import { type KeyboardEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Mood, MoodKey } from "./home-data";
import { ArrowLink, SectionHead } from "./SectionHead";

/**
 * Each mood's colour environment: background and text, every pair AA for small text
 * (ink on lime 13.5:1, paper on black 15.8:1, white on deep vermilion 6.0:1, white on
 * cobalt 8.4:1, ink on paper 15.8:1, ink on stone 14.1:1).
 */
const TONES: Record<MoodKey, string> = {
  think: "bg-lime text-ink",
  night: "bg-ink text-paper",
  heart: "bg-vermilion-deep text-white",
  elsewhere: "bg-cobalt text-white",
  challenge: "bg-paper text-ink",
  past: "bg-surface-sunken text-ink",
};

/**
 * ★ Mood-based discovery as a room that changes colour. The moods are big type, set
 * heavy; the chosen one turns to italic serif with an arrow, the whole section takes the
 * mood's colours, and its three books are replaced through a directional wipe, the top
 * one with its details. Arrow keys move between moods. No request, no reload: every
 * mood's search ran on the server. Its height is fixed by the content of the tallest
 * state, so nothing below moves.
 */
export function MoodRoom({ moods }: { moods: Mood[] }) {
  const t = useT();
  const id = useId();
  const [current, setCurrent] = useState(0);
  const mood = moods[current] ?? moods[0]!;
  const [first, ...rest] = mood.books;

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + moods.length) % moods.length;
    setCurrent(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  return (
    <section
      id="moods"
      aria-labelledby="moods-title"
      className={cn(
        "transition-[background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        TONES[mood.key],
      )}
    >
      <div className="mx-auto grid w-full max-w-shell gap-14 px-6 py-20 md:px-12 lg:py-28 xl:px-16">
        <SectionHead
          id="moods-title"
          number="04"
          line1={t("home.mood.line1")}
          line2={t("home.mood.line2")}
          note={t("home.mood.note")}
        />

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-5">
          <ul aria-label={t("home.mood.pick")} className="grid content-start lg:col-span-6">
            {moods.map((m, i) => {
              const on = i === current;
              return (
                <li key={m.key} className="border-t-2 border-current last:border-b-2">
                  <button
                    id={`${id}-${i}`}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCurrent(i)}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    className="group/mood flex w-full items-center justify-between gap-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current sm:py-4"
                  >
                    <span
                      className={cn(
                        "text-[clamp(1.5rem,1rem+1.6vw,2.5rem)] leading-none tracking-[-0.03em] transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        on
                          ? "translate-x-2 font-editorial font-normal italic"
                          : "font-black uppercase group-hover/mood:translate-x-2",
                      )}
                    >
                      {t(`mood.${m.key}.label`)}
                    </span>
                    <svg
                      aria-hidden
                      viewBox="0 0 16 16"
                      className={cn(
                        "size-6 shrink-0 transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        on ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0",
                      )}
                    >
                      <path
                        d="M2 8h11M9 4l4 4-4 4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="square"
                      />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>

          <div aria-live="polite" className="grid content-start gap-8 lg:col-span-6">
            {/* Keyed by mood: the covers are wiped in from the right, one after another. */}
            <ul key={mood.key} className="grid grid-cols-3 items-end gap-4">
              {[first!, ...rest].map((book, i) => (
                <li
                  key={book.id}
                  style={{ transitionDelay: `${i * 70}ms` }}
                  className="transition-[clip-path,translate] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] [clip-path:inset(0_0_0_0)] motion-reduce:transition-none starting:translate-x-4 starting:[clip-path:inset(0_0_0_100%)]"
                >
                  <Link
                    href={routes.book(book.slug)}
                    className="block rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
                  >
                    <BookCover
                      title={book.title}
                      authorNames={book.authorNames}
                      coverId={book.coverId}
                      imageUrl={book.coverUrl}
                      genreSlug={book.genre.slug}
                      sizes="(min-width: 1024px) 220px, 30vw"
                    />
                    <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div
              key={`${mood.key}-text`}
              className="grid gap-3 border-t-2 border-current pt-4 transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] starting:translate-y-2 starting:opacity-0"
            >
              <p className="text-sm font-semibold uppercase">{t(`mood.${mood.key}.blurb`)}</p>
              <p className="text-[1.5rem] leading-tight font-bold tracking-[-0.02em]">
                {first!.title}
                <span className="font-normal"> — {first!.authorNames}</span>
              </p>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-lg font-semibold tabular-nums">
                  {formatCents(first!.priceCents)}
                </span>
                <ArrowLink href={routes.search(mood.q)}>
                  {t("home.mood.seeAll", { count: mood.total })}
                </ArrowLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
